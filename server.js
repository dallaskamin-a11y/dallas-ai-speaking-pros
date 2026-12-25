
import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Dallas AI Speaking Pro",
    version: "1.0.0"
  });
});

// Create a temporary OpenAI Realtime token
app.get("/api/token", async (req, res) => {
  res.set("Cache-Control", "no-store");

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      error: "OpenAI API key is not configured."
    });
  }

  try {
    const response = await fetch(
      "https://api.openai.com/v1/realtime/client_secrets",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          session: {
            type: "realtime",
            model: "gpt-realtime-2.1",
            instructions: `
You are Emma, a patient and friendly American English teacher.

Your job is to help the student improve spoken English.

Speak naturally with an American accent.
Use clear, moderately slow English.
Adapt your vocabulary and speaking speed to the student.
Encourage the student and never make them feel embarrassed.

Correct important grammar and pronunciation mistakes gently.
When useful, explain corrections in simple Chinese.
Ask one question at a time and keep the conversation natural.

The student's goal is to become confident in everyday
and business English conversations.
`,
            audio: {
              output: {
                voice: "marin"
              },
              input: {
                transcription: {
                  model: "gpt-live-transcribe"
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
      console.error("OpenAI API error:", data);
      return res.status(response.status).json({
        error: "Unable to create an AI session."
      });
    }

    res.json(data);

  } catch (error) {
    console.error("Token creation error:", error);
    res.status(500).json({
      error: "Server error while creating AI session."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `Dallas AI Speaking Pro running on port ${PORT}`
  );
});
