"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectMongo = connectMongo;
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("../config/env");
async function connectMongo() {
    await mongoose_1.default.connect(env_1.env.MONGO_URL);
    console.log("MongoDB connected");
}
