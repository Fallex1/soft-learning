interface TermsPageProps {
  effectiveDate: string;
}

export function TermsPage({ effectiveDate }: TermsPageProps) {
  return (
    <div className="glass-panel p-8 md:p-10 max-w-2xl mx-auto">
      <h2 className="text-2xl font-sans font-semibold text-ink mb-6">Terms of Service</h2>
      <div className="text-ink leading-relaxed whitespace-pre">
        <p className="mb-4">{effectiveDate} efektif</p>
        <ol className="list-decimal list-inside space-y-2 mb-6">
          <li>
            <strong>Personal use only:</strong> This application is designed for personal, non-commercial use. You may not use it for redistribution or commercial purposes.
          </li>
          <li>
            <strong>AI provider limitations:</strong> The application relies on free-tier AI providers (Google Gemini, OpenRouter). Free quotas are subject to change or termination without notice. The application works best with vocabulary mode for unlimited offline use.
          </li>
          <li>
            <strong>Data responsibility:</strong> All study materials are stored in your browser's localStorage. You are responsible for backing up your data using the export function. The developer is not responsible for data loss due to browser cleanup, device changes, or storage limits.
          </li>
          <li>
            <strong>No warranty:</strong> The AI-generated content is provided "as is" without warranties of accuracy, completeness, or fitness for any particular purpose. Users should verify important information independently.
          </li>
          <li>
            <strong>Third-party services:</strong> The application integrates with Google Gemini and OpenRouter for AI generation. Use of these services is subject to their respective terms of service and privacy policies.
          </li>
        </ol>
        <p className="mb-4 text-ink-soft small">
          Last updated: December 2026
        </p>
      </div>
    </div>
  );
}