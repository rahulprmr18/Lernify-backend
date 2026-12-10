import "./lib/env.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { connectDb } from "./database/db.js";
import userRoutes from "./routes/user.js";
import courseRoutes from "./routes/course.js";
import adminRoutes from "./routes/admin.js";

const app = express();

// Only the Learnify frontend (production, its preview deployments, and local dev) may call the API
const allowedOrigins = [
  process.env.frontendurl,
  "http://localhost:5173",
  "http://localhost:4173",
].filter(Boolean);
const previewOrigin = /^https:\/\/learnify-frontend[a-z0-9-]*\.vercel\.app$/;

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) =>
      cb(null, !origin || allowedOrigins.includes(origin) || previewOrigin.test(origin)),
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({ name: "Learnify API", status: "ok" });
});

// Connect (or reuse the connection) before any API route runs
app.use("/api", async (req, res, next) => {
  try {
    await connectDb();
    next();
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    res.status(503).json({ message: "Database unavailable, please try again shortly" });
  }
});

app.use("/api", userRoutes);
app.use("/api", courseRoutes);
app.use("/api", adminRoutes);

app.use((req, res) => res.status(404).json({ message: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.expose ? err.message : "Something went wrong" });
});

// On Vercel the exported app is invoked per request; elsewhere start a server
if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Learnify API running on http://localhost:${port}`));
}

export default app;
