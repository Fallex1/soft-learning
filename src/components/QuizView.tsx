import { useState } from "react";
import type { QuizQuestion } from "@/types/material";

export function QuizView({ title, quiz }: { title: string; quiz: QuizQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  if (quiz.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-16 px-6 text-center text-ink-soft">
        Belum ada kuis di folder ini.
      </div>
    );
  }

  const q = quiz[index];

  function choose(optionIndex: number) {
    if (selected !== null) return;
    setSelected(optionIndex);
    if (optionIndex === q.correctIndex) setScore((s) => s + 1);
  }

  function next() {
    if (index === quiz.length - 1) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  }

  function restart() {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  }

  if (finished) {
    return (
      <div className="max-w-xl mx-auto py-16 px-6 text-center">
        <h2 className="text-2xl font-serif font-semibold mb-2">Selesai</h2>
        <p className="text-ink-soft mb-8">
          Skor kamu: {score} dari {quiz.length}
        </p>
        <button
          onClick={restart}
          className="px-4 py-2 text-sm border border-line rounded hover:border-teal transition-colors"
        >
          Ulangi kuis
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-12 px-6">
      <div className="flex items-baseline justify-between mb-6">
        <h2 className="text-2xl font-serif font-semibold">Kuis · {title}</h2>
        <span className="text-sm text-ink-soft">
          {index + 1} / {quiz.length}
        </span>
      </div>

      <p className="text-lg mb-5 leading-relaxed">{q.question}</p>

      <div className="flex flex-col gap-2">
        {q.options.map((option, i) => {
          const isCorrect = i === q.correctIndex;
          const isSelected = i === selected;
          const showResult = selected !== null;

          let stateClasses = "border-line hover:border-teal";
          if (showResult && isCorrect) stateClasses = "border-teal bg-teal/5";
          else if (showResult && isSelected && !isCorrect) stateClasses = "border-coral bg-coral/5";

          return (
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={showResult}
              className={`text-left px-4 py-3 border rounded text-sm transition-colors ${stateClasses}`}
            >
              {option}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="mt-5 text-sm text-ink-soft border border-line rounded px-4 py-3">
          {q.explanation}
        </div>
      )}

      <div className="mt-8 flex justify-end">
        <button
          onClick={next}
          disabled={selected === null}
          className="px-4 py-2 text-sm border border-line rounded disabled:opacity-40 hover:border-teal transition-colors"
        >
          {index === quiz.length - 1 ? "Lihat skor" : "Lanjut"}
        </button>
      </div>
    </div>
  );
}
