import type { VercelRequest, VercelResponse } from "@vercel/node";

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// Any free model on https://openrouter.ai/models?max_price=0 works here.
// Override via OPENROUTER_MODEL env var without touching code.
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "inclusionai/ling-3.0-flash-vl:free,thinkingmachines/inkling:free,google/gemma-4-26b-a4b-it:free,nvidia/nemotron-3-super-120b-a12b:free,nvidia/nemotron-3-ultra-550b-a55b:free,thinkingmachines/inkling:free,thinkingmachines/inkling-small:free,";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    summary: { type: "STRING" },
    notes: { type: "STRING" },
    flashcards: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          front: { type: "STRING" },
          back: { type: "STRING" },
        },
        required: ["front", "back"],
      },
    },
    quiz: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correctIndex: { type: "INTEGER" },
          explanation: { type: "STRING" },
        },
        required: ["question", "options", "correctIndex", "explanation"],
      },
    },
  },
  required: ["title", "summary", "notes", "flashcards", "quiz"],
};

const PROMPT_INSTRUCTIONS = `Kamu adalah asisten belajar. Berdasarkan teks materi di bawah, buatkan:
- title: judul singkat topik materi ini
- summary: ringkasan 2-4 paragraf inti materi
- notes: catatan belajar lebih detail, boleh pakai heading/bullet dalam format markdown sederhana
- flashcards: 8-15 kartu istilah/konsep penting (front = pertanyaan atau istilah, back = jawaban/penjelasan singkat)
- quiz: 5-10 soal pilihan ganda (4 opsi), dengan correctIndex (index jawaban benar, mulai dari 0) dan explanation singkat kenapa jawaban itu benar

Jawab HANYA dengan data sesuai schema yang diberikan, dalam Bahasa Indonesia, berdasarkan isi teks — jangan mengarang fakta yang tidak ada di teks.`;

class ProviderError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

async function callGemini(text: string, apiKey: string) {
  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: `${PROMPT_INSTRUCTIONS}\n\n--- TEKS MATERI ---\n${text}` }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ProviderError(`Gemini API error ${res.status}: ${body.slice(0, 300)}`, res.status);
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof raw !== "string") {
    throw new ProviderError("Respons Gemini tidak berisi teks yang diharapkan.");
  }
  return JSON.parse(raw);
}

async function callOpenRouter(text: string, apiKey: string) {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: `${PROMPT_INSTRUCTIONS}\n\nBalas hanya dengan JSON valid berbentuk persis:\n{"title": string, "summary": string, "notes": string, "flashcards": [{"front": string, "back": string}], "quiz": [{"question": string, "options": string[], "correctIndex": number, "explanation": string}]}\n\n--- TEKS MATERI ---\n${text}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ProviderError(`OpenRouter API error ${res.status}: ${body.slice(0, 300)}`, res.status);
  }

  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content;
  if (typeof raw !== "string") {
    throw new ProviderError("Respons OpenRouter tidak berisi teks yang diharapkan.");
  }
  return JSON.parse(raw);
}

/** Tries a provider twice (Gemini/OpenRouter both occasionally return
 * slightly malformed JSON on the first try) before giving up on it. */
async function tryProviderTwice(
  fn: (text: string, apiKey: string) => Promise<unknown>,
  text: string,
  apiKey: string
) {
  try {
    return await fn(text, apiKey);
  } catch {
    return await fn(text, apiKey);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const openRouterKey = process.env.OPENROUTER_API_KEY;

  if (!geminiKey && !openRouterKey) {
    res.status(500).json({
      error: "Belum ada API key AI yang diset di server (GEMINI_API_KEY / OPENROUTER_API_KEY).",
    });
    return;
  }

  const text = req.body?.text;
  if (typeof text !== "string" || text.trim().length === 0) {
    res.status(400).json({ error: "Field 'text' kosong atau tidak valid." });
    return;
  }

  const errors: string[] = [];

  if (geminiKey) {
    try {
      const result = await tryProviderTwice(callGemini, text, geminiKey);
      res.setHeader("X-AI-Provider", "gemini");
      res.status(200).json(result);
      return;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Gemini gagal.");
    }
  }

  if (openRouterKey) {
    try {
      const result = await tryProviderTwice(callOpenRouter, text, openRouterKey);
      res.setHeader("X-AI-Provider", "openrouter");
      res.status(200).json(result);
      return;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "OpenRouter gagal.");
    }
  }

  res.status(502).json({
    error: `Semua provider AI gagal. ${errors.join(" | ")}`,
  });
}
