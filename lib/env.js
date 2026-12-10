import dotenv from "dotenv";

// Imported first in index.js so every module sees local env vars (on Vercel they are already set)
dotenv.config({ path: [".env.local", ".env"], quiet: true });
