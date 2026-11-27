# Remote Utility MCP Server

A small, free, no-authentication **Model Context Protocol (MCP)** server built with Node.js and the official `@modelcontextprotocol/sdk`. It runs over **Streamable HTTP**, so any MCP-compatible client — on a laptop, a phone, or a Termux shell on Android — can connect to it remotely using a single URL, with no API keys or sign-ups required for any tool.

It is designed to be deployed once (for free, on Render) and reused as a standing remote MCP endpoint for experiments, agents, and client development.

## Included Tools

| Tool | Description | Data Source |
|---|---|---|
| `get_weather` | Current weather for any city worldwide | Open-Meteo |
| `domain_name_to_ip` | Resolve a domain to its IPv4 / IPv6 addresses | Node.js `dns` module |
| `get_ip_info` | Geolocation and ISP details for an IP (or the server's own IP) | ipwho.is |
| `get_crypto_price` | Current price and 24h change for a cryptocurrency | CoinGecko |
| `check_website_status` | HTTP status code and response time for a URL | Native `fetch` |
| `get_github_user` | Public GitHub profile details for a username | GitHub REST API |

Every tool works without any API key, token, or paid plan.

## Project Structure

```
remote-utility-mcp-server/
├── src/
│   ├── server.js      HTTP server + MCP transport + tool registration
│   └── handlers.js     Tool logic (one function per tool)
├── package.json
├── render.yaml         Render deployment blueprint
└── .gitignore
```

## Run Locally

```bash
npm install
npm start
```

The server starts on `http://0.0.0.0:3001/mcp` by default (override with the `PORT` environment variable).

Health check endpoint: `GET /health`

## Deploy to Render (Free Plan)

1. Push this project to a GitHub repository.
2. In Render, choose **New → Blueprint** and point it at the repository. Render will read `render.yaml` automatically.
3. Once deployed, your remote MCP endpoint will be:
   ```
   https://<your-service-name>.onrender.com/mcp
   ```
4. Connect from any device using this URL in any MCP client.

> Render's free plan spins down after inactivity, so the first request after idling may take a few seconds to respond while the service wakes up.

## Optional Authentication

By default, the server accepts unauthenticated requests. To require a shared secret, set the `MCP_API_KEY` environment variable on Render (or in a local `.env` file). When set, requests must include either:

```
Authorization: Bearer <MCP_API_KEY>
```
or
```
x-api-key: <MCP_API_KEY>
```

Leave `MCP_API_KEY` unset to keep the server fully open.

## Connecting From a Client

Any MCP client using `StreamableHTTPClientTransport` can connect directly:

```bash
node mcp-client.js https://<your-service-name>.onrender.com/mcp
```

## Notes

- Local shell/command execution is intentionally excluded from this server — every tool only makes outbound HTTP calls or does a DNS lookup, so the server has no way to run code on your device or its own host beyond that.
- `check_website_status` has an 8-second timeout to avoid hanging on unreachable hosts.
- Third-party APIs (CoinGecko, GitHub, ipwho.is) enforce their own public rate limits; expect occasional `429` responses under heavy use.
