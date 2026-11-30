import { app } from "./app";
import { env } from "./config/env";
import { connectMongo } from "./lib/mongo";

async function main() {
  await connectMongo();
  app.listen(env.PORT, () => console.log(`API running on http://localhost:${env.PORT}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});