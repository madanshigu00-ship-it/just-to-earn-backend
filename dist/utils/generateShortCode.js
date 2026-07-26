"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateReferralCode = exports.generateShortCode = void 0;
const nanoid_1 = require("nanoid");
// Alphanumeric, no ambiguous characters (0/O, 1/l) to keep links easy to read/type.
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const nanoid = (0, nanoid_1.customAlphabet)(alphabet, 7);
const generateShortCode = () => nanoid();
exports.generateShortCode = generateShortCode;
const generateReferralCode = () => nanoid();
exports.generateReferralCode = generateReferralCode;
//# sourceMappingURL=generateShortCode.js.map