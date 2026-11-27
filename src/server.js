const http = require('node:http');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const {
  StreamableHTTPServerTransport,
} = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { z } = require('zod');
const {
  handleGetWeather,
  handleDomainToIp,
  handleGetIpInfo,
  handleGetCryptoPrice,
  handleCheckWebsiteStatus,
  handleGetGithubUser,
getCurrentTime,
codeForceScan
} = require('./handlers.js');

const PORT = Number(process.env.PORT) || 3001;
const HOST = '0.0.0.0';
const MCP_API_KEY = process.env.MCP_API_KEY || '';

function toToolResult(promise) {
  return promise
    .then((data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }))
    .catch((err) => ({
      isError: true,
      content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
    }));
}

function createMcpServer() {
  const server = new McpServer({
    name: 'remote-utility-mcp-server',
    version: '1.1.0',
  });




server.tool(
  'codeforces_user_info',
  'Get Codeforces user profile and rating information for a handle.',
  {
    username: z.string().min(1).describe('Codeforces handle, e.g., tourist'),
  },
  ({ username }) => toToolResult(codeForceScan({ username }))
);

server.tool(
  'get_current_time',
  'Get the current date and time for a given IANA timezone (defaults to Asia/Dhaka).',
  {
    timezone: z.string().optional().describe('IANA timezone, e.g., Asia/Dhaka, America/New_York'),
  },
  ({ timezone }) => toToolResult(getCurrentTime({ timezone }))
);

  server.tool(
    'get_weather',
    'Get current weather information for any city worldwide.',
    {
      city: z.string().min(1).describe('City name, e.g., Dhaka'),
    },
    ({ city }) => toToolResult(handleGetWeather({ city }))
  );

  server.tool(
    'domain_name_to_ip',
    'Resolve a domain name to IPv4 and IPv6 addresses.',
    {
      domain: z.string().min(1).describe('Domain name, e.g., example.com'),
    },
    ({ domain }) => toToolResult(handleDomainToIp({ domain }))
  );

  server.tool(
    'get_ip_info',
    'Get location and ISP details for an IP address, or the server\'s own IP if omitted.',
    {
      ip: z.string().optional().describe('Optional IPv4 or IPv6 address'),
    },
    ({ ip }) => toToolResult(handleGetIpInfo({ ip }))
  );

  server.tool(
    'get_crypto_price',
    'Get current price and 24h change for a cryptocurrency (e.g., bitcoin, ethereum).',
    {
      coinId: z.string().min(1).describe('CoinGecko coin ID, e.g., bitcoin'),
      vsCurrency: z.string().optional().default('usd').describe('Target currency, e.g., usd'),
    },
    ({ coinId, vsCurrency }) => toToolResult(handleGetCryptoPrice({ coinId, vsCurrency }))
  );

  server.tool(
    'check_website_status',
    'Check if a website is up, its HTTP status code, and response time in milliseconds.',
    {
      url: z.string().min(1).describe('Full URL to check, e.g., https://example.com'),
    },
    ({ url }) => toToolResult(handleCheckWebsiteStatus({ url }))
  );

  server.tool(
    'get_github_user',
    'Get public GitHub profile details for a username.',
    {
      username: z.string().min(1).describe('GitHub username, e.g., torvalds'),
    },
    ({ username }) => toToolResult(handleGetGithubUser({ username }))
  );

  return server;
}

function isAuthorized(req) {
  if (!MCP_API_KEY) return true;
  const authHeader = req.headers['authorization'] || '';
  const tokenHeader = req.headers['x-api-key'] || '';
  return authHeader === `Bearer ${MCP_API_KEY}` || tokenHeader === MCP_API_KEY;
}

const httpServer = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  if (urlPath !== '/mcp') {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not Found' }));
    return;
  }

  if (!isAuthorized(req)) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unauthorized' }));
    return;
  }

  try {
    const server = createMcpServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on('close', () => {
      transport.close();
      server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (err) {
    console.error('MCP request handling error:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Internal Server Error' }));
    }
  }
});

httpServer.listen(PORT, HOST, () => {
  console.log(`Remote MCP Server running on http://${HOST}:${PORT}/mcp`);
});
