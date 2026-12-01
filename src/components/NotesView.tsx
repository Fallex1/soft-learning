import ReactMarkdown from 'react-markdown';

interface NotesViewProps {
  title: string;
  sections: Array<{ sourceFileName: string; notes: string }>;
}

export function NotesView({ sections }: NotesViewProps) {
  return (
    <div className="glass-panel p-6 md:p-8 max-w-2xl flex flex-col gap-10">
      {sections.map((s) => (
        <div key={s.sourceFileName}>
          <p className="text-sm font-medium text-ink-soft mb-2">{s.sourceFileName}</p>
          <div className="text-ink leading-relaxed prose prose-sm max-w-none">
            <ReactMarkdown>{s.notes}</ReactMarkdown>
          </div>
        </div>
      ))}
    </div>
  );
}
