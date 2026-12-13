import http from "http";
import { app } from "./app";
import { env } from "./config/env";
import { connectMongo } from "./lib/mongo";
import { initSockets } from "./sockets";

async function main() {
  await connectMongo();
  const server = http.createServer(app);
  initSockets(server);
  server.listen(env.PORT, () => console.log(`API running on http://localhost:${env.PORT}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});