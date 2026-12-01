# PRD Soft Learning

Dec 1, 2026 · @Leffi

## 1. Product Overview

Soft Learning is a personal web app that turns an uploaded PDF (or a plain-text vocabulary list) into a summary, study notes, flashcards and a multiple-choice quiz, organised in folders by subject. This PRD describes the product as it exists in the repository at version 0.1.0 and defines what should come next.

**Problem.** Reading a long PDF handout and then making your own flashcards and practice questions is slow, and most people skip it. The README frames the app as built for personal use, with the AI step running at no cost.

**Solution.** The user drops a PDF into a subject folder. The text is extracted in the browser, sent to a serverless function that calls a free-tier LLM, and the validated result is stored locally. Vocabulary tables skip the AI entirely and are parsed directly, so there is no cap on the number of cards.

**Product principles** (taken from the README design constraints):

- Personal use first: no accounts, no backend database, all study data stays in the browser.
- Free to run: Gemini free keys with an OpenRouter free-model fallback, hosted on Vercel.
- Honest UI: no fake reviews, fake metrics or fake user counters; no purple gradients, pill buttons, emoji icons or heavy animation.
- Content in Indonesian by default; the AI is prompted to answer in Bahasa Indonesia and not to invent facts absent from the source text.

## 2. Goals and Success Metrics

The goal for the next release is that one PDF becomes a usable study set in under two minutes, and that the user keeps coming back to study from it. The repo has no analytics today, so the targets below are proposed and should be measured with simple local counters or manual testing, never with invented numbers.

**Goals**

- Turn any text-based PDF up to the current limits into a complete study set (summary, notes, flashcards, quiz) without manual cleanup.
- Make studying sticky: progress and weak items survive a page reload.
- Keep the app free to run and the data private to the user's browser.

**Non-goals for the next release**

- User accounts, cloud sync or sharing between users.
- OCR for scanned PDFs, audio or video input.
- Payments, ads or any public growth features.

| Metric | Proposed target | How to measure |
| --- | --- | --- |
| Upload to first flashcard, AI mode | under 90 seconds for a 20-page PDF | Timestamps around `generateMaterial` |
| Generation success rate | at least 95% of uploads end in a valid study set | Count success and error states in the upload flow |
| Flashcards per AI upload | at least 15 (the prompt's own minimum) | Length of `flashcards` in the response |
| Vocabulary mode capacity | no cap; at least 500 rows parsed in under 5 seconds | Manual test with a long `.txt` list |
| Return study sessions | at least 3 per week per active folder | Local session counter, added in Phase 2 |
| Crash-free loads | 100%, including corrupt localStorage | Manual test: load with malformed saved data |

## 3. Target Users and Personas

The primary user is the author: a student who studies from PDF handouts and wants flashcards and quizzes without making them by hand. The personas below are inferred from the code and README, not from user research.

| Persona | Situation | What they need from the app |
| --- | --- | --- |
| Subject student (primary) | Has lecture PDFs per course, studies on phone and laptop | Drop in a PDF, get notes and a quiz, study in short sets of 10 |
| Language learner | Has vocabulary tables such as German-Indonesian word lists (the parser handles rows like `der Vater` with its Indonesian meaning) | Every row becomes a flashcard and a quiz question, no AI limit, accurate answers |
| Occasional friend or classmate | Might be shown the site by the author | No sign-up, works instantly, data stays on their own device |

**Usage context.** The layout is responsive, with a mobile drawer menu for folders, so phone use is a first-class case. Study sessions are short, which is why flashcards and quizzes are served in sets of 10.

## 4. Feature Scope

The core upload-to-quiz loop already works; the gaps are around data safety, progress tracking and launch readiness. Priority: P0 must ship before launch, P1 is the next release, P2 is later.

| Feature | Status in repo | Priority |
| --- | --- | --- |
| Folders and subfolders, with a sidebar and a mobile drawer | Shipped | - |
| PDF upload with in-browser text extraction (pdf.js, max 60 pages, 60,000 characters) | Shipped | - |
| AI generation of title, summary, notes, flashcards and quiz, validated with Zod | Shipped | - |
| Provider fallback: Gemini keys 1 to 10, then OpenRouter with up to 3 free models | Shipped | - |
| Vocabulary mode: `.txt` (`term \| meaning`) or PDF table, no AI, unlimited cards and auto-built quiz | Shipped | - |
| Flashcards: flip card, shuffled sets of 10, reshuffle after the last set | Shipped | - |
| Quiz: shuffled sets of 10, instant right/wrong feedback, explanation, score per set | Shipped | - |
| Cancel an upload in progress | Shipped | - |
| Combined summary, notes, flashcards and quiz per folder, with a Sources tab | Shipped | - |
| Export and import of all data as a JSON file (localStorage is the only copy today) | Missing | P0 |
| Delete and rename for folders and materials (`deleteFolder` exists in storage but is not wired to the UI, and orphaned materials are kept) | Missing | P0 |
| Warn when a PDF exceeds 60 pages or 60,000 characters, instead of silently cutting text | Missing | P0 |
| Launch checklist: privacy policy page, terms page, real favicon, custom domain, end-to-end test with a real PDF | Open in README | P0 |
| Fix design-rule violations: the folder chip uses an emoji and pill-shaped buttons (`rounded-full`), which the README forbids | Bug | P0 |
| Render notes as real markdown (the AI is asked for markdown, but the view shows raw text with `whitespace-pre-wrap`) | Missing | P1 |
| Save study progress: cards marked known or unknown, quiz history, wrong-answer review | Missing | P1 |
| Detect duplicate uploads of the same file in one folder | Missing | P1 |
| Regenerate or edit a single flashcard or question | Missing | P1 |
| Search across folders and materials | Missing | P2 |
| Spaced repetition schedule for flashcards | Missing | P2 |
| Optional OCR for scanned PDFs | Missing | P2 |
| Optional cloud sync | Missing | P2 |

## 5. Functional Requirements

Requirements marked "exists" describe current behaviour and act as regression criteria; the others are new. IDs are for reference in tickets.

**Main user flow**

1. The user creates a folder, for example one per course, and optionally a subfolder.
2. The user clicks "Upload PDF" and picks a file. Vocabulary mode is a checkbox that also accepts `.txt`.
3. The app reads the text in the browser, then either calls the AI (normal mode) or parses rows directly (vocabulary mode).
4. The result is validated and saved to the folder, and the app opens the Summary tab.
5. The user studies through Notes, Flashcards and Quiz. Several PDFs in one folder are combined into a single deck and quiz.

| ID | Requirement | Acceptance criteria | State |
| --- | --- | --- | --- |
| FR-1 | Create folders and subfolders | A new folder appears at the top of the sidebar and becomes active; a subfolder shows as a chip in its parent and offers a back link | Exists |
| FR-2 | Accept PDF input in normal mode | Non-PDF files are rejected with a clear message; text is extracted line by line using Y position | Exists |
| FR-3 | Reject unreadable PDFs | A PDF with no extractable text shows an error that mentions scanned images without OCR | Exists |
| FR-4 | Tell the user when text was truncated | If the PDF is over 60 pages the upload is refused (exists); if text passes 60,000 characters the user is told how much was used (new) | Partial |
| FR-5 | Generate a study set with AI | Response contains title, summary, notes, at least 1 flashcard and at least 1 quiz question; `correctIndex` is within the options; invalid output is rejected with a retry message | Exists |
| FR-6 | Fall back across providers | On failure of one Gemini key the next is tried, then OpenRouter; the server returns 502 with all errors only if every provider fails | Exists |
| FR-7 | Vocabulary mode | Each `term \| meaning` line becomes a card; a quiz is built only if there are at least 4 pairs, with 3 wrong options drawn from other meanings | Exists |
| FR-8 | Cancel processing | Cancel aborts the request and returns to idle with no saved material | Exists |
| FR-9 | Study flashcards | Cards are shuffled in sets of 10, flip on click, show overall position, and reshuffle after the last set | Exists |
| FR-10 | Study the quiz | One question at a time, options locked after the first answer, correct and chosen answers coloured, explanation shown, score per set | Exists |
| FR-11 | Back up and restore data | Export downloads one JSON file of folders and materials; import validates it and merges without overwriting existing ids | New, P0 |
| FR-12 | Delete and rename | Folder delete asks for confirmation and also deletes its subfolders and materials; materials can be removed individually | New, P0 |
| FR-13 | Show markdown in notes | Headings and bullets from the AI render as formatted text | New, P1 |
| FR-14 | Remember study progress | Each card can be marked known or unknown; wrong quiz answers can be replayed as their own set; state survives reload | New, P1 |
| FR-15 | Handle full storage | If localStorage is full the save fails visibly and the user is offered the export from FR-11, instead of losing the new material silently | New, P0 |

## 6. Technical Architecture and Non-Functional Requirements

Soft Learning is a React single-page app plus one serverless function, and the function exists only to keep the AI keys off the client.

&#91;embedded content: system architecture · browser, serverless function, AI providers\]

The accent box is the only server call; vocabulary mode never reaches it, and the browser keeps the results.

**Data model.** A `Folder` has an id, name, creation time and an optional `parentId`. A `MaterialSet` belongs to one folder and holds the title, source file name, summary, notes, a list of flashcards (front, back) and a list of quiz questions (question, options, `correctIndex`, explanation). A folder's deck and quiz are built by merging all its materials at read time.

| Area | Requirement | Current state |
| --- | --- | --- |
| Privacy | Study data stays in the browser. Only the extracted PDF text goes to the function and on to Google or OpenRouter, and the privacy page must say so | Data is in localStorage; privacy page missing |
| Secrets | API keys live only in server environment variables, never in the client bundle | Met: keys are read from `process.env` in `api/generate.ts` |
| Time limit | Generation must finish or fail with a readable message within the function's 60-second limit | `maxDuration` is 60 in `vercel.json` |
| Reliability | Invalid AI output and corrupt saved data never crash the app | Met: Zod validation and a safe empty fallback in `storage.ts` |
| Input limits | 60 pages and 60,000 characters per upload | Page limit refuses the file; character limit cuts text silently |
| Storage size | Browsers typically allow about 5 MB of localStorage per site, so growth must be handled | Not handled, see FR-15 |
| Configuration | Model names can change without a code edit | `GEMINI_MODEL` and `OPENROUTER_MODELS` env variables exist |
| Responsive and accessible | Works on a phone; every action reachable by keyboard; readable contrast | Mobile drawer exists; keyboard and contrast not yet audited |
| Testing | Automated tests cover the vocabulary parser, the Zod schema and the storage fallbacks | No tests in the repo |

## 7. Roadmap, Risks and Open Questions

Launch readiness comes first: the app has no backup path and several launch items in the README are still open. No dates are set because none were given; phases are ordered by priority from section 4.

&#91;embedded content: roadmap · 3 phases, 2 gates, not to scale\]

Phases are ordered by priority, not dated; each gate must pass before the next phase starts.

**Risks**

| Risk | Impact | Mitigation |
| --- | --- | --- |
| All data lives in one browser's localStorage | Clearing site data or switching device erases every study set | JSON export and import (FR-11); storage-full handling (FR-15) |
| `/api/generate` is a public endpoint that spends the author's API keys, and the code has no rate limit or access check | Anyone who finds the URL can exhaust the free quota | Add a basic rate limit or origin check before public launch |
| Free AI quotas and free OpenRouter models change or disappear | Generation fails for everyone | Multiple Gemini keys and model lists are configurable by env variable; show a clear error; vocabulary mode keeps working without AI |
| The default Gemini model name may be retired | Every Gemini call fails until the name is updated | `GEMINI_MODEL` override already exists; check the model list before launch |
| AI writes a wrong flashcard or quiz answer | The user memorises a mistake | Prompt forbids invented facts; add edit and delete per card and question (P1) |
| Study material is sent to Google or OpenRouter | Users may not expect it | Say so on the privacy page and next to the upload button |
| The vocabulary PDF parser is tuned to one table layout | Rows are skipped without notice | Show "parsed N of M lines"; keep recommending the `.txt` format |

**Open questions**

- Is Soft Learning staying personal-only, or will other people use it? This decides whether the privacy page, terms page and abuse protection are required or optional.
- Is syncing between phone and laptop needed, or is manual export and import enough?
- Should the AI output language be selectable? The prompt currently fixes it to Bahasa Indonesia.
- Which custom domain will be used for launch?
