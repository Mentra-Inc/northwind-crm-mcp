# Northwind CRM — sample MCP server by Mentra

A public sample of what Mentra builds for B2B SaaS APIs: your product inside
Claude, ChatGPT and Cursor. Fictional Northwind CRM data, zero dependencies,
no network calls, no secrets, nothing stored.

## Run it

```bash
npx -y mentra-northwind-crm-mcp
```

Requires Node.js 18+. The server speaks MCP over stdio (JSON-RPC 2.0).

## Add it to your AI client

```json
{
  "mcpServers": {
    "northwind-crm": {
      "command": "npx",
      "args": ["-y", "mentra-northwind-crm-mcp"]
    }
  }
}
```

## Tools

| Tool | Access | What it does |
|---|---|---|
| `search_customers` | read-only | Search customers by name, plan or status |
| `get_customer` | read-only | Full customer record by ID |
| `list_open_tickets` | read-only | Open support tickets, newest first |
| `create_ticket` | write | Create a support ticket — **blocked unless a human passes `confirm: true`** |

The confirmation gate is the point: in a production build, writes, scopes,
tenant isolation and audit logging are enforced server-side, not left to the
model's good behaviour.

## Production build

Mentra builds MCP servers for B2B SaaS APIs, fixed price and async:
OAuth 2.1 remote server, scoped tools, confirmation-gated writes, audit log,
rate limits, tests and install docs — in 7 days.

Starter $1,500 · Standard $2,900 · Care $249/mo

Live demo: https://www.mentrainc.ca/demos/ · hello@mentrainc.ca

## License

MIT. Sample data is fictional; any resemblance to real companies is
coincidental.
