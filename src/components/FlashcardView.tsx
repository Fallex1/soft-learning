import { useState } from "react";
import type { Flashcard } from "@/types/material";

export function FlashcardView({ title, flashcards }: { title: string; flashcards: Flashcard[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (flashcards.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-16 px-6 text-center text-ink-soft">
        Belum ada flashcard di folder ini.
      </div>
    );
  }

  const card = flashcards[index];

  function go(delta: number) {
    setFlipped(false);
    setIndex((i) => Math.min(Math.max(i + delta, 0), flashcards.length - 1));
  }

  return (
    <div className="max-w-xl mx-auto py-12 px-6">
      <div className="flex items-baseline justify-between mb-6">
        <h2 className="text-2xl font-serif font-semibold">Flashcard · {title}</h2>
        <span className="text-sm text-ink-soft">
          {index + 1} / {flashcards.length}
        </span>
      </div>

      <button
        onClick={() => setFlipped((f) => !f)}
        className="w-full h-64 border border-line rounded-md bg-panel flex items-center justify-center px-8 text-center hover:border-teal transition-colors"
      >
        <p className="text-lg leading-relaxed">{flipped ? card.back : card.front}</p>
      </button>

      <p className="text-center text-xs text-ink-soft mt-3">
        Klik kartu untuk {flipped ? "lihat pertanyaan" : "lihat jawaban"}
      </p>

      <div className="flex justify-between mt-8">
        <button
          onClick={() => go(-1)}
          disabled={index === 0}
          className="px-4 py-2 text-sm border border-line rounded disabled:opacity-40 hover:border-teal transition-colors"
        >
          Sebelumnya
        </button>
        <button
          onClick={() => go(1)}
          disabled={index === flashcards.length - 1}
          className="px-4 py-2 text-sm border border-line rounded disabled:opacity-40 hover:border-teal transition-colors"
        >
          Selanjutnya
        </button>
      </div>
    </div>
  );
}
