"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
require("dotenv/config");
const process_1 = __importDefault(require("process"));
const zod_1 = require("zod");
const schema = zod_1.z.object({
    PORT: zod_1.z.coerce.number().default(4000),
    NODE_ENV: zod_1.z.string().default("development"),
    DATABASE_URL: zod_1.z.string(),
    JWT_ACCESS_SECRET: zod_1.z.string().min(16),
    JWT_REFRESH_SECRET: zod_1.z.string().min(16),
    CLIENT_URL: zod_1.z.string().default("http://localhost:5173"),
    MONGO_URL: zod_1.z.string().default("mongodb://localhost:27017/teamspace"),
});
exports.env = schema.parse(process_1.default.env);
