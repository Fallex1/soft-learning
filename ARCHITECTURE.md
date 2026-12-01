# Soft Learning — System Architecture

**Version:** 0.1.0 (Baseline & P0/P1 Roadmap)  
**Date:** December 1, 2026  
**Deployment Target:** Vercel (Static SPA + Serverless Function)

---

## 1. Architectural Overview & Design Principles

Soft Learning is a **local-first, zero-cost, privacy-centric Single-Page Application (SPA)** designed to transform PDF handouts and plain-text vocabulary lists into structured study materials (summaries, notes, flashcards, and multiple-choice quizzes).

### Core Architectural Tenets
1. **Browser-First Persistence:** There is no backend database, user authentication, or server-side session state. All folders, generated study sets, and future study progress reside exclusively in the client's `localStorage`.
2. **Thin Stateless Compute:** A single Vercel Serverless Function (`api/generate.ts`) exists solely to proxy requests to external LLM providers, ensuring API keys are never exposed in the client bundle.
3. **Zero-Cost Operation & Resilience:** The AI layer relies exclusively on free-tier quotas using a sequential key-rotation and multi-provider fallback strategy. Vocabulary parsing bypasses the server entirely.
4. **Strict Validation Boundary:** All external inputs (LLM responses, uploaded files, `localStorage` payloads, and JSON imports) pass through runtime schema validation (Zod) or safe fallbacks to guarantee crash-free execution.

---

## 2. System Context & Data Flow

Only one operation leaves the user's browser: sending extracted plain text to the serverless AI endpoint during standard PDF processing.

```
+-------------------------------------------------------------------------+
| Browser (React, TypeScript, Vite)                                       |
|                                                                         |
|  +--------------+    +---------------+    +--------------------------+  |
|  |  UploadView  |--->| pdfExtract.ts |    |      vocabParse.ts       |  |
|  | (PDF / .txt) |    |   (pdf.js)    |    | (Direct table/row parse) |  |
|  +--------------+    +-------+-------+    +------------+-------------+  |
|                              |                         |                |
|                     (Standard AI Mode)          (Vocabulary Mode)       |
|                              v                         |                |
|                      +---------------+                 |                |
|                      |    api.ts     |                 |                |
|                      | (Zod Schema)  |                 |                |
|                      +-------+-------+                 |                |
|                              |                         |                |
|                              |        +----------------+                |
|                              v        v                                 |
|                      +---------------+                                  |
|                      |  storage.ts   |                                  |
|                      | (localStorage)|                                  |
|                      +---------------+                                  |
+------------------------------|------------------------------------------+
                               | HTTPS POST (Extracted Text Only)
                               v
+-------------------------------------------------------------------------+
| Vercel Serverless Function (maxDuration: 60s)                           |
|                                                                         |
|  +-------------------------------------------------------------------+  |
|  | api/generate.ts                                                   |  |
|  |  1. Iterate GEMINI_API_KEY_1 ... GEMINI_API_KEY_10                |  |
|  |  2. Fallback to OPENROUTER_API_KEY (up to 3 free models)          |  |
|  +-----------------------------------+-------------------------------+  |
+--------------------------------------|----------------------------------+
                                       |
                        +--------------+--------------+
                        v                             v
             +---------------------+       +---------------------+
             | Google Gemini API   |       |   OpenRouter API    |
             | (Primary Free Tier) |       | (Fallback Models)   |
             +---------------------+       +---------------------+
```

### Processing Pipelines

#### A. Standard AI Mode (PDF Handouts)
1. **Ingestion (`UploadView`):** Accepts `.pdf` files. Supports `AbortController` cancellation at any stage, returning the UI to an idle state without partial writes.
2. **Client-Side Extraction (`pdfExtract.ts`):** Uses `pdf.js` to extract text line-by-line based on vertical (`Y`) coordinates.
   - *Guardrails:* Rejects files exceeding **60 pages** or containing zero extractable text (e.g., scanned PDFs without OCR). Truncates text at **60,000 characters** (P0 requires surfacing a truncation notice to the user).
3. **AI Generation (`api.ts` $\rightarrow$ `api/generate.ts`):** Transmits extracted text to the serverless function. Prompts instruct the model to output structured JSON in **Bahasa Indonesia** without hallucinating facts outside the source text.
4. **Validation & Storage (`api.ts` $\rightarrow$ `storage.ts`):** Validates the returned payload against a strict Zod schema (ensuring required fields, minimum counts, and valid `correctIndex` bounds) before persisting to `localStorage`.

#### B. Vocabulary Mode (`.txt` or Structured PDF Tables)
1. **Ingestion:** Accepts `.txt` (`term | meaning` format) or tabular PDFs.
2. **Deterministic Parsing (`vocabParse.ts`):** Parses rows directly in the browser with zero network calls and no card cap.
3. **Quiz Synthesis:** If $\ge 4$ term-meaning pairs exist, the client automatically generates multiple-choice questions by sampling 3 distractors from other meanings in the same dataset.

---

## 3. Component & Module Architecture

| Module / File | Layer | Responsibility |
| :--- | :--- | :--- |
| **`UploadView`** | UI / Presentation | File selection, mode toggle (AI vs. Vocabulary), progress states, cancellation trigger, and privacy/truncation notices. |
| **Folder & Study Views** | UI / Presentation | Responsive layout with desktop sidebar and mobile drawer. Renders Summary, Notes (Markdown in P1), Flashcards (shuffled sets of 10), Quiz (sets of 10 with instant feedback), and Sources. |
| **`pdfExtract.ts`** | Client Domain | Wraps `pdf.js` worker; reconstructs lines via `Y`-coordinate grouping; enforces the 60-page and 60,000-character limits. |
| **`vocabParse.ts`** | Client Domain | Parses `term \| meaning` rows and tabular layouts; synthesizes flashcards and distractor-based quiz items locally. |
| **`api.ts`** | Client Network | Manages `fetch` lifecycle, request cancellation, HTTP error handling, and Zod response validation. |
| **`storage.ts`** | Client Persistence | Encapsulates `localStorage` read/write operations, safe JSON parsing fallbacks, cascade deletions (P0), JSON export/import (P0), and study progress state (P1). |
| **`api/generate.ts`** | Serverless Backend | Stateless POST handler; orchestrates sequential key/model fallback across Gemini and OpenRouter within a 60-second execution budget. |

---

## 4. Data Model & Storage Strategy

All application state is serialized as JSON inside browser `localStorage` (subject to the standard ~5 MB browser origin quota).

### Entity Schemas

```typescript
interface Folder {
  id: string;
  name: string;
  createdAt: number;
  parentId?: string; // Supports nested subfolders
}

interface Flashcard {
  id?: string;       // Needed in P1 for progress tracking & single-card editing
  front: string;
  back: string;
  status?: 'known' | 'unknown'; // P1: Study progress persistence
}

interface QuizQuestion {
  id?: string;       // Needed in P1 for wrong-answer replay & editing
  question: string;
  options: string[]; // Length >= 2 (4 in standard/vocab generation)
  correctIndex: number; // Validated: 0 <= correctIndex < options.length
  explanation: string;
}

interface MaterialSet {
  id: string;
  folderId: string;
  title: string;
  sourceFileName: string;
  createdAt: number;
  summary: string;
  notes: string;     // Markdown formatted text
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
}
```

### Runtime Aggregation & Integrity Rules
- **Read-Time Deck Merging:** A folder does not store a duplicate copy of its cards or questions. When a user opens a folder, its combined deck and quiz pool are dynamically aggregated from all `MaterialSet` records matching `folderId` (and optionally child folders), then shuffled and sliced into **sets of 10**.
- **Cascade Deletion (P0):** Deleting a `Folder` must recursively delete all child subfolders (`parentId`) and all associated `MaterialSet` entries to prevent orphaned records from consuming `localStorage` quota.
- **Backup & Merge Import (P0):** Exporting serializes all `Folder` and `MaterialSet` records into a single downloadable `.json` file. Importing validates the file structure via Zod and merges records by `id` without overwriting existing entries.
- **Quota Exhaustion Handling (P0):** `storage.ts` must catch `QuotaExceededError` during writes, alert the user visibly, and surface the JSON export action so newly generated material is not silently lost.

---

## 5. Serverless AI Fallback Architecture (`api/generate.ts`)

Because free-tier APIs enforce strict rate limits (RPM/TPM) and occasionally deprecate models, `api/generate.ts` implements a deterministic waterfall failover chain:

1. **Primary Tier — Google Gemini Key Rotation:**
   - Reads `GEMINI_API_KEY_1` through `GEMINI_API_KEY_10` and `GEMINI_MODEL` from `process.env`.
   - Attempts generation sequentially across configured keys. On rate limit (`429`), quota exhaustion, or transient error, immediately advances to the next key.
2. **Secondary Tier — OpenRouter Model Fallback:**
   - If all Gemini keys fail, reads `OPENROUTER_API_KEY` and `OPENROUTER_MODELS` (comma-separated list of up to 3 free models) from `process.env`.
   - Attempts each configured model sequentially.
3. **Terminal Failure:**
   - If every provider and model fails, returns `HTTP 502 Bad Gateway` containing an aggregated error summary for client diagnostics.
4. **Execution Constraint:**
   - Configured in `vercel.json` with `maxDuration: 60`. Total waterfall retries must complete within 60 seconds to avoid platform timeouts.

---

## 6. Non-Functional Requirements & Security

| Concern | Architectural Control |
| :--- | :--- |
| **Secret Management** | All LLM API keys reside exclusively in Vercel server environment variables (`process.env`). Zero secrets are bundled into Vite client assets. |
| **Data Privacy** | Study sets never touch a database. Extracted text is transmitted transiently to Google Gemini or OpenRouter solely for inference. Privacy policy and upload UI disclosures must state this explicitly (P0). |
| **Endpoint Abuse Protection** | `api/generate.ts` is publicly reachable. Before public launch (P0/Launch Gate), add origin verification (`Origin`/`Referer` header check) and/or lightweight IP rate limiting to prevent external quota exhaustion. |
| **Fault Tolerance** | Corrupt `localStorage` payloads fall back safely to an empty state on boot (`100%` crash-free loads). Malformed LLM JSON is caught by Zod validation and rejected with a user-friendly retry prompt. |
| **Configurability** | Model identifiers (`GEMINI_MODEL`, `OPENROUTER_MODELS`) are externalized via environment variables so retired free models can be swapped without code deployments. |
| **UI & Accessibility** | Responsive mobile-first layout with drawer navigation. Must adhere to strict design constraints (no emoji icons, no `rounded-full` pill buttons, no purple gradients) and pass keyboard navigation & contrast checks. |

---

## 7. Phased Technical Roadmap

### Phase 1: Launch Readiness (P0 — Pre-Launch Gate)
- **Data Portability & Safety:** Implement JSON export/import with Zod schema validation (`FR-11`) and `QuotaExceededError` fallback handling (`FR-15`).
- **Lifecycle Management:** Wire cascading folder/subfolder deletion and material deletion/renaming into `storage.ts` and the UI (`FR-12`).
- **Input Transparency:** Display explicit character truncation feedback when PDFs exceed 60,000 characters (`FR-4`) and surface parsed line counts (`N of M`) in vocabulary PDF mode.
- **Compliance & Security:** Add `/privacy` and `/terms` routes, remove design-rule violations (emoji chips, pill buttons), and add basic abuse protection on `/api/generate`.

### Phase 2: Enhanced Study Loop (P1 — Next Release Gate)
- **Rich Notes Rendering:** Integrate a lightweight, sanitized Markdown renderer (e.g., `react-markdown`) for AI-generated notes (`FR-13`).
- **Persistent Progress:** Extend `Flashcard` and `QuizQuestion` schemas to store `known`/`unknown` status and missed question IDs in `localStorage`, enabling wrong-answer replay sets (`FR-14`).
- **Content Refinement & Hygiene:** Add duplicate file detection per folder and inline editing/regeneration for individual flashcards or quiz questions.
- **Automated Testing:** Introduce unit tests (Vitest) covering `vocabParse.ts`, Zod validation schemas, and `storage.ts` fallback/merge logic.

### Phase 3: Future Expansion (P2 — Unscheduled)
- Client-side full-text search across folders and materials.
- Spaced repetition scheduling (e.g., SM-2 algorithm) stored locally.
- Optional client-side OCR (e.g., Tesseract.js) for scanned PDFs.
- Optional opt-in cloud sync (requiring authentication and backend storage).