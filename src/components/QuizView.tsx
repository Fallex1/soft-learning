import { useMemo, useState } from "react";
import { shuffle, chunk } from "@/lib/shuffle";
import type { QuizQuestion } from "@/types/material";

const BATCH_SIZE = 10;

export function QuizView({ title, quiz }: { title: string; quiz: QuizQuestion[] }) {
  const [round, setRound] = useState(0);
  const [batchIndex, setBatchIndex] = useState(0);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [batchScore, setBatchScore] = useState(0);
  const [batchDone, setBatchDone] = useState(false);

  const batches = useMemo(() => chunk(shuffle(quiz), BATCH_SIZE), [quiz, round]);

  if (quiz.length === 0) {
    return <p className="text-sm text-ink-soft">Belum ada kuis di folder ini.</p>;
  }

  const batch = batches[batchIndex];
  const isLastBatch = batchIndex === batches.length - 1;

  function choose(optionIndex: number) {
    if (selected !== null) return;
    setSelected(optionIndex);
    if (optionIndex === batch[qIndex].correctIndex) setBatchScore((s) => s + 1);
  }

  function next() {
    if (qIndex === batch.length - 1) {
      setBatchDone(true);
      return;
    }
    setQIndex((i) => i + 1);
    setSelected(null);
  }

  function nextBatch() {
    setQIndex(0);
    setSelected(null);
    setBatchScore(0);
    setBatchDone(false);
    if (isLastBatch) {
      setRound((r) => r + 1);
      setBatchIndex(0);
    } else {
      setBatchIndex((b) => b + 1);
    }
  }

  if (batchDone) {
    return (
      <div className="max-w-xl mx-auto text-center py-16 px-4">
        <h2 className="text-2xl font-sans font-semibold mb-2">Set {batchIndex + 1} selesai</h2>
        <p className="text-ink-soft mb-8">
          Skor: {batchScore} dari {batch.length}
        </p>
        <button
          onClick={nextBatch}
          className="px-4 py-2 text-sm text-teal glass-btn rounded hover:bg-teal hover:text-white transition-colors"
        >
          {isLastBatch ? "Mulai ulang (acak)" : "Lanjut ke 10 soal berikutnya"}
        </button>
      </div>
    );
  }

  const q = batch[qIndex];

  return (
    <div className="max-w-xl mx-auto py-8 px-4 md:px-8">
      <div className="flex items-baseline justify-between mb-1">
        <h2 className="text-2xl font-sans font-semibold">{title}</h2>
        <span className="text-sm text-ink-soft">
          {qIndex + 1} / {batch.length}
        </span>
      </div>
      <p className="text-xs text-ink-soft mb-6">
        Set {batchIndex + 1} dari {batches.length}
      </p>

      <p className="text-lg mb-5 leading-relaxed text-ink">{q.question}</p>

      <div className="flex flex-col gap-2">
        {q.options.map((option, i) => {
          const isCorrect = i === q.correctIndex;
          const isSelected = i === selected;
          const showResult = selected !== null;

          let stateClasses = "glass-btn hover:border-teal";
          if (showResult && isCorrect) stateClasses = "glass-btn border-teal bg-teal/5";
          else if (showResult && isSelected && !isCorrect)
            stateClasses = "glass-btn border-coral bg-coral/5";

          return (
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={showResult}
              className={`text-left px-4 py-3 rounded text-sm text-ink transition-colors ${stateClasses}`}
            >
              {option}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="mt-5 text-sm text-ink-soft glass-panel-sm rounded px-4 py-3">
          {q.explanation}
        </div>
      )}

      <div className="mt-8 flex justify-end">
        <button
          onClick={next}
          disabled={selected === null}
          className="px-4 py-2 text-sm text-ink glass-btn rounded disabled:opacity-40 hover:border-teal transition-colors"
        >
          {qIndex === batch.length - 1 ? "Lihat skor set ini" : "Lanjut"}
        </button>
      </div>
    </div>
  );
}
