# Remote Utility MCP Server

A small, free, **fully public** [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server built with Node.js and the official `@modelcontextprotocol/sdk`. It runs over **Streamable HTTP** and is already deployed — anyone can connect to it instantly with a single URL. No sign-up, no API key, no payment, for the server itself or for any of the tools it exposes.

## 🔗 Live Endpoint

```
https://remote-mcp-server-c1cx.onrender.com/mcp
```

Health check: `https://remote-mcp-server-c1cx.onrender.com/health`

> This server runs on Render's free tier. If it has been idle for a while, the first request may take 20–30 seconds while the instance wakes up — subsequent requests are fast.

## What This Is

MCP is an open protocol that lets AI assistants and agents call external tools through a standard interface instead of a custom integration per tool. This repository is a ready-to-use **remote** MCP server: instead of installing anything locally, any MCP-compatible client — an AI assistant, an IDE, or your own script — can point at the URL above and immediately get access to the tools below.

## Available Tools

| Tool | What it does | Data Source |
|---|---|---|
| `get_weather` | Current weather for any city worldwide | Open-Meteo |
| `domain_name_to_ip` | Resolve a domain name to its IPv4 / IPv6 addresses | Node.js `dns` module |
| `get_ip_info` | Geolocation and ISP details for an IP address (or the server's own IP if none given) | ipwho.is |
| `get_crypto_price` | Current price and 24h change for a cryptocurrency | CoinGecko |
| `check_website_status` | HTTP status code and response time for any URL | Native `fetch` |
| `get_github_user` | Public GitHub profile details for a username | GitHub REST API |
| `getCurrentTime`| get current time best on timezon |
| `codeForceScan` | Public Codeforce profile details |
Every tool call returns plain JSON. No tool requires any secret, token, or paid plan — that includes the underlying data sources, not just this server.

## Using It in Your Own Project

### Option 1 — Claude Desktop / Claude Code

Add this to your MCP client configuration (for Claude Desktop, inside `claude_desktop_config.json`; the key name may differ slightly by client):

```json
{
  "mcpServers": {
    "remote-utility": {
      "url": "https://remote-mcp-server-c1cx.onrender.com/mcp"
    }
  }
}
```

### Option 2 — VS Code / Cursor (`mcp.json`)

```json
{
  "servers": {
    "remote-utility": {
      "type": "http",
      "url": "https://remote-mcp-server-c1cx.onrender.com/mcp"
    }
  }
}
```

### Option 3 — Your Own Node.js Client

Using the official SDK's `StreamableHTTPClientTransport`:

```javascript
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const client = new Client({ name: "my-app", version: "1.0.0" });
const transport = new StreamableHTTPClientTransport(
  new URL("https://remote-mcp-server-c1cx.onrender.com/mcp")
);

await client.connect(transport);

const { tools } = await client.listTools();
console.log(tools);

const result = await client.callTool({
  name: "get_weather",
  arguments: { city: "Dhaka" }
});
console.log(result);

await client.close();
```

### Option 4 — Raw `curl` (for debugging or non-JS clients)

```bash
curl -X POST https://remote-mcp-server-c1cx.onrender.com/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/list"
  }'
```

## Running Your Own Copy

```bash
git clone https://github.com/yeasin4745/remote-mcp-server.git

cd remote-mcp-server
npm install
npm start
```

The server starts on `http://0.0.0.0:3001/mcp` by default (override the port with the `PORT` environment variable).

### Deploying to Render (Free Plan)

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and point it at the repository — `render.yaml` configures everything automatically.
3. Your own live endpoint will be `https://<your-service-name>.onrender.com/mcp`.

### Optional: Restricting Access

This deployment is intentionally public so anyone can use it freely. If you fork this project and want to lock down your own copy instead, set an `MCP_API_KEY` environment variable — when set, every request must include either:

```
Authorization: Bearer <MCP_API_KEY>
```
or
```
x-api-key: <MCP_API_KEY>
```

Leave it unset (as this deployment does) to keep the server fully open.

## Project Structure

```
remote-utility-mcp-server/
├── src/
│   ├── server.js       HTTP server + MCP transport + tool registration
│   └── handlers.js     Tool logic — one function per tool
├── package.json
├── render.yaml          Render deployment blueprint
└── .gitignore
```

## Design Notes

- No local shell or command execution is exposed — every tool only makes an outbound HTTP call or a DNS lookup, so the server cannot run arbitrary code on its own host or anyone else's device.
- `check_website_status` enforces an 8-second timeout so one slow target can't hang the server.
- Upstream APIs (CoinGecko, GitHub, ipwho.is, Open-Meteo) have their own public rate limits; under heavy concurrent use you may occasionally see a `429` response passed through from them.
- A fresh `McpServer` instance is created per request rather than shared across connections, which keeps the implementation simple and stateless — appropriate for a small utility server, though a high-traffic deployment would want a pooled or persistent-session design instead.

## License

Free to use, fork, and modify for learning or your own projects.
