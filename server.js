
import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Basic middleware
app.use(express.json({ limit: "1mb" }));

// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Dallas AI Speaking Pro",
    version: "1.0.0"
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Dallas AI Speaking Pro running on port ${PORT}`);
});
