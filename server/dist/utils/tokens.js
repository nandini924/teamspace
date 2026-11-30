"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashToken = exports.generateToken = exports.verifyAccessToken = exports.signAccessToken = void 0;
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const signAccessToken = (userId) => jsonwebtoken_1.default.sign({ sub: userId }, env_1.env.JWT_ACCESS_SECRET, { expiresIn: 15 * 60 });
exports.signAccessToken = signAccessToken;
const verifyAccessToken = (token) => {
    const payload = jsonwebtoken_1.default.verify(token, env_1.env.JWT_ACCESS_SECRET);
    return payload.sub;
};
exports.verifyAccessToken = verifyAccessToken;
const generateToken = () => crypto_1.default.randomBytes(32).toString("hex");
exports.generateToken = generateToken;
const hashToken = (token) => crypto_1.default.createHash("sha256").update(token).digest("hex");
exports.hashToken = hashToken;
