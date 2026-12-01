interface PrivacyPageProps {
  disclosure: string;
}

export function PrivacyPage({ disclosure }: PrivacyPageProps) {
  return (
    <div className="glass-panel p-8 md:p-10 max-w-2xl mx-auto">
      <h2 className="text-2xl font-sans font-semibold text-ink mb-6">Privacy Policy</h2>
      <div className="text-ink leading-relaxed whitespace-pre">
        <p className="mb-4">{disclosure}</p>
        <ol className="list-decimal list-inside space-y-2 mb-6">
          <li>
            <strong>Data stored locally:</strong> All your study materials, folders, and progress are stored exclusively in your browser's localStorage. No data is sent to our servers or any third-party database.
          </li>
          <li>
            <strong>AI generation:</strong> When you use the AI summarization/flashcard/quiz feature, the extracted text from your PDF is sent to Google Gemini or OpenRouter API for generation. This is the only data transmitted externally.
          </li>
          <li>
            <strong>No accounts or tracking:</strong> The application does not require any user account, does not track your study habits, and does not collect personal information.
          </li>
          <li>
            <strong>Vocabulary mode:</strong> Uses only local parsing of .txt or PDF files without any AI or network calls.
          </li>
        </ol>
        <p className="mb-4 text-ink-soft small">
          Last updated: December 2026
        </p>
      </div>
    </div>
  );
}