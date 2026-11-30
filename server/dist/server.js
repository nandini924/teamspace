"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const env_1 = require("./config/env");
const mongo_1 = require("./lib/mongo");
async function main() {
    await (0, mongo_1.connectMongo)();
    app_1.app.listen(env_1.env.PORT, () => console.log(`API running on http://localhost:${env_1.env.PORT}`));
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
