#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createHawkMcpServer } from "../src/hawk-tools.js";

const server = createHawkMcpServer({
  publicApiBase: process.env.HAWK_API_BASE || "https://hawk.xtremerippleprotocol.online",
  internalApiBase: process.env.HAWK_API_BASE || "https://hawk.xtremerippleprotocol.online",
  apiKey: process.env.HAWK_API_KEY || "",
  version: "1.0.0",
});

const transport = new StdioServerTransport();
await server.connect(transport);
