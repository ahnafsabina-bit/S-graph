import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

app.post("/api/generate-diagram", async (req, res) => {
  const { topic, category } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "Topic is required" });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Generate a simple, clean, and educational scientific diagram for the topic: "${topic}" within the category: "${category}".
      The diagram should be a well-structured SVG. 
      Include clear labels and a short explanation.
      Return the output as a JSON object.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "svg", "labels", "short_explanation"],
          properties: {
            title: { type: Type.STRING },
            svg: { type: Type.STRING, description: "The complete SVG code for the diagram" },
            labels: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            short_explanation: { type: Type.STRING }
          },
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from Gemini");
    }

    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Error generating diagram:", error);
    res.status(500).json({ error: error.message || "Failed to generate diagram" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
