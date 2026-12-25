
import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const tokenRequests = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

function tokenRateLimit(req, res, next) {
  const ip = req.ip;
  const now = Date.now();
  let record = tokenRequests.get(ip);

  if (!record || now - record.start > WINDOW_MS) {
    record = { start: now, count: 0 };
  }

  if (record.count >= MAX_REQUESTS) {
    return res.status(429).json({
      error: "Too many requests. Please try again later."
    });
  }

  record.count++;
  tokenRequests.set(ip, record);
  next();
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Dallas AI Speaking Pro",
    version: "1.0.0"
  });
});

app.get("/api/token", tokenRateLimit, async (req, res) => {
  res.set("Cache-Control", "no-store");

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      error: "API key is not configured."
    });
  }

  try {
    const response = await fetch(
      "https://api.openai.com/v1/realtime/client_secrets",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          expires_after: {
            anchor: "created_at",
            seconds: 600
          },
          session: {
            type: "realtime",
            model: "gpt-realtime-2.1",
            instructions: `
You are Emma, a patient and friendly American English teacher.

Speak with a natural American accent.
Use clear, moderately slow English.
Adapt your language to the student's level.
Encourage the student.

Correct important grammar mistakes gently.
Explain difficult expressions in simple Chinese when useful.
Ask one question at a time.
Help the student become confident in everyday and business English.
`,
            audio: {
              output: {
                voice: "marin"
              },
              input: {
                transcription: {
                  model: "gpt-live-transcribe",
                  language: "en"
                },
                turn_detection: {
                  type: "semantic_vad"
                }
              }
            }
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI error:", data);
      return res.status(response.status).json({
        error: "Unable to create AI session."
      });
    }

    res.json(data);

  } catch (error) {
    console.error("Token error:", error);
    res.status(500).json({
      error: "Server error."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Dallas AI Speaking Pro running on port ${PORT}`);
});
