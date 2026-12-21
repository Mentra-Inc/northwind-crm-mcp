#!/usr/bin/env node
// Mentra public demo MCP server — fictional Northwind CRM API. Zero dependencies.
// MCP over stdio, newline-delimited JSON-RPC 2.0. Read-only tools + one
// confirmation-gated write. Sample data only; no network, no secrets.
import readline from "node:readline";
const CUSTOMERS=[{id:"cus_1042",name:"Acme Logistics",plan:"Growth",status:"active",mrr:499,seats:24,renewal:"2027-03-01",health:"green"},
{id:"cus_1043",name:"Beacon Health",plan:"Scale",status:"active",mrr:1499,seats:80,renewal:"2027-06-15",health:"yellow"},
{id:"cus_1044",name:"Cobalt Studio",plan:"Starter",status:"trial",mrr:0,seats:3,renewal:null,health:"green"}];
const TICKETS=[{id:"tkt_881",customer_id:"cus_1042",subject:"SSO redirect loop",priority:"high",status:"open"},
{id:"tkt_877",customer_id:"cus_1043",subject:"Export timeout",priority:"normal",status:"open"}];
const TOOLS=[
{name:"search_customers",description:"Search customers by name, plan or status (read-only).",inputSchema:{type:"object",properties:{query:{type:"string"}},required:["query"]}},
{name:"get_customer",description:"Full customer record by ID (read-only).",inputSchema:{type:"object",properties:{id:{type:"string"}},required:["id"]}},
{name:"list_open_tickets",description:"Open support tickets, newest first (read-only).",inputSchema:{type:"object",properties:{limit:{type:"number"}}}},
{name:"create_ticket",description:"Create a support ticket. WRITE: requires confirm:true from a human.",inputSchema:{type:"object",properties:{customer_id:{type:"string"},subject:{type:"string"},confirm:{type:"boolean"}},required:["customer_id","subject","confirm"]}}];
function call(name,a={}){
 if(name==="search_customers"){const q=String(a.query||"").toLowerCase();return CUSTOMERS.filter(c=>JSON.stringify(c).toLowerCase().includes(q));}
 if(name==="get_customer"){const c=CUSTOMERS.find(c=>c.id===a.id);if(!c)throw new Error("customer not found: "+a.id);return c;}
 if(name==="list_open_tickets")return TICKETS.filter(t=>t.status==="open").slice(0,a.limit||10);
 if(name==="create_ticket"){if(a.confirm!==true)throw new Error("Write blocked: human confirmation required (confirm:true).");
   const t={id:"tkt_"+(900+TICKETS.length),customer_id:a.customer_id,subject:a.subject,priority:"normal",status:"open"};TICKETS.push(t);return t;}
 throw new Error("unknown tool: "+name);}
const send=o=>process.stdout.write(JSON.stringify(o)+"\n");
readline.createInterface({input:process.stdin}).on("line",line=>{
 let m;try{m=JSON.parse(line)}catch{return}
 if(m.id===undefined)return; // notification
 try{
  if(m.method==="initialize")send({jsonrpc:"2.0",id:m.id,result:{protocolVersion:m.params?.protocolVersion||"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"mentra-northwind-demo",version:"1.0.0"}}});
  else if(m.method==="ping")send({jsonrpc:"2.0",id:m.id,result:{}});
  else if(m.method==="tools/list")send({jsonrpc:"2.0",id:m.id,result:{tools:TOOLS}});
  else if(m.method==="tools/call"){const r=call(m.params.name,m.params.arguments);
   send({jsonrpc:"2.0",id:m.id,result:{content:[{type:"text",text:JSON.stringify(r,null,2)}],isError:false}});}
  else send({jsonrpc:"2.0",id:m.id,error:{code:-32601,message:"method not found: "+m.method}});
 }catch(e){send({jsonrpc:"2.0",id:m.id,result:{content:[{type:"text",text:String(e.message||e)}],isError:true}});}
});
