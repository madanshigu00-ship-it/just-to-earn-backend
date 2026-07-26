import { customAlphabet } from "nanoid";

// Alphanumeric, no ambiguous characters (0/O, 1/l) to keep links easy to read/type.
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

const nanoid = customAlphabet(alphabet, 7);

export const generateShortCode = (): string => nanoid();

export const generateReferralCode = (): string => nanoid();
