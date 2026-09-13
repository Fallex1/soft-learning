import { aiResponseSchema, type AiResponse } from "@/schemas/aiResponseSchema";
import type { MaterialSet } from "@/types/material";

export class GenerateError extends Error {}

/**
 * Sends extracted PDF text to the serverless function, validates the
 * response, and returns a ready-to-store MaterialSet tagged with its
 * folder. Never returns partially-valid data — either a complete
 * MaterialSet, or it throws.
 */
export async function generateMaterial(
  text: string,
  sourceFileName: string,
  folderId: string,
  signal?: AbortSignal
): Promise<MaterialSet> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new GenerateError(
      body?.error ?? `Gagal generate materi (status ${res.status}).`
    );
  }

  const json = await res.json();
  const parsed = aiResponseSchema.safeParse(json);

  if (!parsed.success) {
    throw new GenerateError(
      "Hasil dari AI tidak sesuai format yang diharapkan. Coba upload ulang."
    );
  }

  return toMaterialSet(parsed.data, sourceFileName, folderId);
}

function toMaterialSet(
  data: AiResponse,
  sourceFileName: string,
  folderId: string
): MaterialSet {
  return {
    id: crypto.randomUUID(),
    folderId,
    title: data.title,
    sourceFileName,
    createdAt: new Date().toISOString(),
    summary: data.summary,
    notes: data.notes,
    flashcards: data.flashcards.map((f) => ({ id: crypto.randomUUID(), ...f })),
    quiz: data.quiz.map((q) => ({ id: crypto.randomUUID(), ...q })),
  };
}
