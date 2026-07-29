import "dotenv/config";
import { createServer } from "node:http";
import { createApp } from "./app.js";
import { attachWebSocketServer } from "./lib/ws.js";

const port = Number(process.env.PORT ?? 4000);
const app = createApp();
const server = createServer(app);
attachWebSocketServer(server);

server.listen(port, () => {
  console.log(`NgaKhom API listening on http://localhost:${port}`);
});
