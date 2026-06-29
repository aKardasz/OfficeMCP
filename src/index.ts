import { createServerApp } from "./server.js";
import { config } from "./config.js";

const app = createServerApp();

app.listen(config.PORT, config.HOST, () => {
  console.log(`Office MCP server listening on ${config.publicBaseUrl.toString()}`);
});
