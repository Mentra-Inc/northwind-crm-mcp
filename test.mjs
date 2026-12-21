#!/usr/bin/env node
// Smoke test for the Northwind CRM MCP server (no dependencies).
// Verifies registry metadata consistency and exercises the stdio
// JSON-RPC protocol: initialize, tools/list, a read tool, and the
// confirmation gate on the write tool.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

const pkg = JSON.parse(await readFile(new URL("./package.json", import.meta.url), "utf8"));
const serverJson = JSON.parse(await readFile(new URL("./server.json", import.meta.url), "utf8"));

assert.equal(pkg.mcpName, "io.github.Mentra-Inc/northwind-crm");
assert.equal(serverJson.name, pkg.mcpName, "server.json name must match package.json mcpName");
assert.equal(pkg.repository.url, "git+https://github.com/Mentra-Inc/northwind-crm-mcp.git");
assert.equal(serverJson.repository.url, "https://github.com/Mentra-Inc/northwind-crm-mcp");
assert.equal(serverJson.repository.source, "github");
assert.equal(serverJson.packages[0].identifier, pkg.name);
assert.equal(serverJson.packages[0].registryType, "npm");
assert.equal(serverJson.version, pkg.version);
assert.equal(serverJson.packages[0].version, pkg.version);

const child = spawn(process.execPath, [new URL("./server.mjs", import.meta.url).pathname], {
  stdio: ["pipe", "pipe", "pipe"],
});
let stderr = "";
child.stderr.setEncoding("utf8");
child.stderr.on("data", (chunk) => { stderr += chunk; });

const pending = new Map();
let buffer = "";
child.stdout.setEncoding("utf8");
child.stdout.on("data", (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, newline).trim();
    buffer = buffer.slice(newline + 1);
    if (!line) continue;
    const message = JSON.parse(line);
    const resolve = pending.get(message.id);
    if (resolve) {
      pending.delete(message.id);
      resolve(message);
    }
  }
});

function rpc(id, method, params) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for ${method}. stderr: ${stderr}`)),
      5000,
    );
    pending.set(id, (message) => { clearTimeout(timer); resolve(message); });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

try {
  const init = await rpc(1, "initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "northwind-crm-test", version: "1.0.0" },
  });
  assert.equal(init.result.serverInfo.name, "mentra-northwind-demo");
  assert.equal(init.result.serverInfo.version, pkg.version);
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

  const tools = await rpc(2, "tools/list", {});
  const names = tools.result.tools.map((tool) => tool.name).sort();
  assert.deepEqual(names, ["create_ticket", "get_customer", "list_open_tickets", "search_customers"]);

  const search = await rpc(3, "tools/call", {
    name: "search_customers",
    arguments: { query: "acme" },
  });
  assert.equal(search.result.isError, false);
  assert.match(search.result.content[0].text, /Acme Logistics/);

  const blocked = await rpc(4, "tools/call", {
    name: "create_ticket",
    arguments: { customer_id: "cus_1042", subject: "Smoke test", priority: "low" },
  });
  assert.equal(blocked.result.isError, true, "create_ticket must require confirm:true");
  assert.match(blocked.result.content[0].text, /confirm:true/);

  console.log("ok - metadata consistent, initialize/tools/list/search_customers work, create_ticket is confirmation-gated");
} finally {
  child.stdin.end();
  child.kill();
}
