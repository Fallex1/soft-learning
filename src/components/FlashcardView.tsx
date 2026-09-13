import { useMemo, useState } from "react";
import { shuffle, chunk } from "@/lib/shuffle";
import type { Flashcard } from "@/types/material";

const BATCH_SIZE = 10;

export function FlashcardView({ title, flashcards }: { title: string; flashcards: Flashcard[] }) {
  const [round, setRound] = useState(0); // bumped to force a reshuffle
  const [batchIndex, setBatchIndex] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [batchDone, setBatchDone] = useState(false);

  const batches = useMemo(() => chunk(shuffle(flashcards), BATCH_SIZE), [flashcards, round]);

  if (flashcards.length === 0) {
    return <p className="text-sm text-ink-soft">Belum ada flashcard di folder ini.</p>;
  }

  const batch = batches[batchIndex];
  const isLastBatch = batchIndex === batches.length - 1;

  function goPrev() {
    setFlipped(false);
    setCardIndex((i) => Math.max(i - 1, 0));
  }

  function goNext() {
    setFlipped(false);
    if (cardIndex < batch.length - 1) {
      setCardIndex((i) => i + 1);
      return;
    }
    // Finished this batch of 10 — pause here instead of jumping straight
    // into the next set.
    setBatchDone(true);
  }

  function continueToNextBatch() {
    setCardIndex(0);
    setFlipped(false);
    setBatchDone(false);
    if (isLastBatch) {
      // Went through every card once — reshuffle and start a fresh round.
      setRound((r) => r + 1);
      setBatchIndex(0);
    } else {
      setBatchIndex((b) => b + 1);
    }
  }

  if (batchDone) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 md:px-8 text-center">
        <h2 className="text-2xl font-serif font-semibold mb-2">Set {batchIndex + 1} selesai</h2>
        <p className="text-ink-soft mb-8">{batch.length} kartu sudah dipelajari.</p>
        <button
          onClick={continueToNextBatch}
          className="px-4 py-2 text-sm border border-teal text-teal rounded hover:bg-teal hover:text-white transition-colors"
        >
          {isLastBatch ? "Mulai lagi dari awal (acak)" : "Lanjut ke set berikutnya"}
        </button>
      </div>
    );
  }

  const card = batch[cardIndex];
  const isLastCardInBatch = cardIndex === batch.length - 1;
  const overallSeen = batchIndex * BATCH_SIZE + cardIndex + 1;

  return (
    <div className="max-w-xl mx-auto py-8 px-4 md:px-8">
      <div className="flex items-baseline justify-between mb-1">
        <h2 className="text-2xl font-serif font-semibold">{title}</h2>
        <span className="text-sm text-ink-soft">
          {overallSeen} / {flashcards.length}
        </span>
      </div>
      <p className="text-xs text-ink-soft mb-6">
        Set {batchIndex + 1} dari {batches.length} · Kartu {cardIndex + 1}/{batch.length}
      </p>

      <div className="w-full h-64" style={{ perspective: "1200px" }}>
        <button
          onClick={() => setFlipped((f) => !f)}
          className="relative w-full h-full text-left"
          style={{
            transformStyle: "preserve-3d",
            transition: "transform 0.5s",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          <div
            className="absolute inset-0 border border-line rounded-md bg-panel flex items-center justify-center px-8 text-center hover:border-teal"
            style={{ backfaceVisibility: "hidden" }}
          >
            <p className="text-lg leading-relaxed">{card.front}</p>
          </div>
          <div
            className="absolute inset-0 border border-teal rounded-md bg-panel flex items-center justify-center px-8 text-center"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <p className="text-lg leading-relaxed">{card.back}</p>
          </div>
        </button>
      </div>

      <p className="text-center text-xs text-ink-soft mt-3">
        Klik kartu untuk {flipped ? "lihat pertanyaan" : "lihat jawaban"}
      </p>

      <div className="flex justify-between mt-8">
        <button
          onClick={goPrev}
          disabled={cardIndex === 0}
          className="px-4 py-2 text-sm border border-line rounded disabled:opacity-40 hover:border-teal transition-colors"
        >
          Sebelumnya
        </button>
        <button
          onClick={goNext}
          className="px-4 py-2 text-sm border border-line rounded hover:border-teal transition-colors"
        >
          {isLastCardInBatch ? "Selesai set ini" : "Selanjutnya"}
        </button>
      </div>
    </div>
  );
}
