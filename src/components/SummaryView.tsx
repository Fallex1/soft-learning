interface SummaryViewProps {
  title: string;
  sections: Array<{ sourceFileName: string; summary: string }>;
}

export function SummaryView({ sections }: SummaryViewProps) {
  return (
    <div className="max-w-2xl py-8 px-4 md:px-8 flex flex-col gap-10">
      {sections.map((s) => (
        <div key={s.sourceFileName}>
          <p className="text-sm text-ink-soft mb-2">{s.sourceFileName}</p>
          <div className="text-ink leading-relaxed whitespace-pre-wrap">{s.summary}</div>
        </div>
      ))}
    </div>
  );
}
