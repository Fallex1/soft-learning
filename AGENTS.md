# AGENTS.md — Soft Learning Engineering & Agent Guidelines

This document defines the architectural boundaries, design constraints, coding standards, and functional requirements for AI coding agents working on **Soft Learning** (v0.1.0+).

---

## 1. Project Context & Core Philosophy

**Soft Learning** is a personal, local-first web application that turns text-based PDFs or plain-text vocabulary lists into summaries, study notes, flashcards, and multiple-choice quizzes organized by subject folders.

### Non-Negotiable Principles
1. **Local-First & Zero Database:** Never introduce user accounts, authentication flows, or backend databases. All folders, materials, and study progress live exclusively in browser `localStorage`.
2. **Zero-Cost Operation:** Hosting is on Vercel (static SPA + 1 serverless function). AI inference runs strictly on free tiers (Google Gemini keys 1–10, falling back to OpenRouter free models).
3. **Bahasa Indonesia Default:** AI system prompts must instruct the model to generate content in **Bahasa Indonesia** and strictly forbid hallucinating facts absent from the source text.
4. **Honest & Minimalist UI:** Strictly follow the design rules in Section 3.

---

## 2. Repository Map & Architectural Boundaries

Do not invent new backend endpoints or move client logic to the server. Only **one** operation (`POST /api/generate`) ever leaves the browser.

* `src/components/UploadView.tsx` (UI): Handles file selection (`.pdf` or `.txt`), Vocabulary mode toggle, cancellation (`AbortController`), and truncation/privacy warnings.
* `src/lib/pdfExtract.ts` (Client): Uses `pdf.js` to extract text line-by-line sorted by `Y` coordinate. Enforces the **60-page limit** and **60,000-character limit**.
* `src/lib/vocabParse.ts` (Client): Deterministic parser for `term | meaning` rows (`.txt` or tabular PDFs). **Never calls `/api/generate`.** Builds multiple-choice distractors locally when $\ge 4$ pairs exist.
* `src/lib/api.ts` (Client): Calls `/api/generate` and validates responses using **Zod**.
* `src/lib/storage.ts` (Client): Manages `localStorage` persistence with safe empty fallbacks on corrupt JSON, cascade deletions, JSON backup export/import, and `QuotaExceededError` handling.
* `api/generate.ts` (Vercel Serverless Function): Reads keys from `process.env`, iterates `GEMINI_API_KEY_1`..`10` (using `GEMINI_MODEL`), then falls back to `OPENROUTER_API_KEY` (iterating `OPENROUTER_MODELS`). Must complete within `maxDuration: 60` (`vercel.json`).

### Security & Secret Rules
* **NEVER** prefix AI API keys with `VITE_` or reference them in `src/`. All secrets belong strictly in `api/generate.ts` via `process.env`.
* When hardening `/api/generate` for launch (P0), validate `Origin`/`Referer` headers or apply lightweight rate limiting without breaking local development.

---

## 3. Strict UI & Design Constraints ("Honest UI")

Agents modifying any UI component or Tailwind classes **MUST** obey these rules:
* **NO purple gradients** anywhere in the app.
* **NO pill-shaped buttons** (`rounded-full` is forbidden on buttons and interactive chips—use subtle rectangular/rounded corners like `rounded-md` or `rounded`).
* **NO emoji icons** in UI chrome, buttons, or folder chips (use clean SVG icons or plain text). *Note: Existing emoji usage in folder chips is a known P0 bug to be removed.*
* **NO heavy animations** (keep transitions fast, subtle, and functional).
* **NO fake social proof** (no fake user counters, fake reviews, or fabricated analytics).
* **Mobile-First:** Preserve the responsive layout, including the mobile drawer for folder navigation and 10-item batches for flashcards and quizzes.

---

## 4. Data Contracts & Storage Rules

```typescript
export interface Folder {
  id: string;
  name: string;
  createdAt: number;
  parentId?: string;
}

export interface Flashcard {
  id?: string;
  front: string;
  back: string;
  status?: 'known' | 'unknown'; // P1
}

export interface QuizQuestion {
  id?: string;
  question: string;
  options: string[];
  correctIndex: number; // Must satisfy: 0 <= correctIndex < options.length
  explanation: string;
}

export interface MaterialSet {
  id: string;
  folderId: string;
  title: string;
  sourceFileName: string;
  createdAt: number;
  summary: string;
  notes: string;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
}
```

### Mandatory Storage & Validation Guardrails
1. **Crash-Free Boot:** `storage.ts` must catch `JSON.parse` errors on corrupt `localStorage` data and fall back safely to empty arrays without crashing.
2. **Quota Handling (FR-15):** Wrap `localStorage.setItem` in `try/catch`. On `QuotaExceededError`, surface a visible error state and prompt the user to export their data as JSON (`FR-11`) so newly generated materials are never silently dropped.
3. **Cascade Deletion (FR-12):** Deleting a folder must delete all descendant subfolders (`parentId`) and all `MaterialSet` items belonging to those folders. Never leave orphaned materials in `localStorage`.
4. **Zod Validation:** Every AI response and every imported JSON backup file must be validated with Zod before saving. Ensure `correctIndex` is within bounds of `options`.

---

## 5. Priority Roadmap & Task Scope

When implementing features, respect the PRD priority order. Do not build P2 features while P0 items remain incomplete.

### P0 — Launch Readiness (Highest Priority)
* **JSON Export & Import (`FR-11`):** Export all folders and materials to a single `.json` file. Import must validate via Zod and merge by `id` without overwriting existing records.
* **Delete & Rename (`FR-12`):** Wire cascading folder delete, folder rename, and individual material delete/rename into the UI.
* **Truncation & Parser Feedback (`FR-4`):** Warn the user explicitly when a PDF exceeds 60,000 characters (stating how much text was used) rather than truncating silently. In Vocabulary PDF mode, display `"parsed N of M lines"`.
* **Storage-Full Protection (`FR-15`):** Catch `QuotaExceededError` and offer immediate JSON download.
* **Design Bug Fixes & Launch Pages:** Remove emoji icons and `rounded-full` buttons/chips; add `/privacy` (disclosing that extracted text is sent to Google/OpenRouter) and `/terms` pages; add basic abuse protection to `api/generate.ts`.

### P1 — Next Release (Study Stickiness)
* **Markdown Notes (`FR-13`):** Render AI-generated `notes` as formatted Markdown (headings, lists, bold) instead of raw `whitespace-pre-wrap` text.
* **Study Progress Persistence (`FR-14`):** Allow marking flashcards `known`/`unknown`, persist quiz history, and offer a replay mode for wrong answers across page reloads.
* **Hygiene & Editing:** Detect duplicate file uploads within the same folder; allow inline editing or regeneration of individual flashcards and quiz questions.

### P2 — Out of Scope Unless Explicitly Requested
* Global search, spaced repetition scheduling, client-side OCR for scanned PDFs, and cloud sync/accounts.

---

## 6. Testing & Verification Checklist

Before concluding any task, verify:
1. **Regression Check (`FR-1` to `FR-10`):**
   * Folder and subfolder creation works; active folder state and back-links render properly.
   * Non-PDFs and scanned/image-only PDFs fail gracefully with clear messages mentioning lack of OCR.
   * Upload cancellation (`FR-8`) aborts in-flight requests and writes nothing to `localStorage`.
   * Vocabulary mode parses `term | meaning` cleanly without hitting `/api/generate`, building a quiz only when $\ge 4$ pairs exist.
2. **Unit Tests (Vitest):** When adding or modifying logic in `vocabParse.ts`, Zod schemas in `api.ts`, or fallback/merge/cascade logic in `storage.ts`, write or update deterministic unit tests covering edge cases (malformed JSON, empty inputs, `QuotaExceededError`).
3. **Design Audit:** Confirm zero emojis, zero `rounded-full` buttons, and zero purple gradients were introduced in modified JSX/TSX files.