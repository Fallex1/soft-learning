# Soft Learning --- Product & Technical Specification

> **Document type:** Implementation specification\
> **Product:** Soft Learning\
> **Version baseline:** 0.1.0\
> **Source:** PRD Soft Learning, dated December 1, 2026\
> **Status:** Derived from the supplied PRD
>
> This document describes the current product baseline and the
> next-release requirements. Requirements marked **Existing** are
> regression criteria; requirements marked **New** or **Partial** must
> be implemented or completed according to their priority.

------------------------------------------------------------------------

## 1. Product Overview

Soft Learning is a personal, responsive web application that converts
uploaded PDFs or plain-text vocabulary lists into study materials.
Materials are organized into folders and can include:

-   A generated title and summary.
-   Structured study notes.
-   Flashcards.
-   Multiple-choice quiz questions.

The application is designed for personal use. Study data remains in the
user's browser; there are no user accounts, cloud database, or sharing
features in the next release.

### 1.1 Problem

Reading long course handouts and manually creating notes, flashcards,
and practice questions is time-consuming. Soft Learning automates this
preparation so the user can spend more time studying.

### 1.2 Solution

1.  The user creates or selects a subject folder.
2.  The user uploads a text-based PDF, or selects vocabulary mode and
    uploads a `.txt` list (or a supported vocabulary PDF table).
3.  PDF text is extracted in the browser.
4.  Normal mode sends extracted text to a serverless function, which
    calls a free-tier LLM provider.
5.  Vocabulary mode parses term--meaning pairs locally and does not call
    an AI provider.
6.  The result is validated and stored in browser `localStorage`.
7.  The user studies the combined materials in Summary, Notes,
    Flashcards, Quiz, and Sources views.

### 1.3 Product Principles

-   **Personal use first:** No accounts, backend database, or
    user-to-user sharing.
-   **Local-first privacy:** Study data stays in the browser. Only
    extracted PDF text required for AI generation is sent to the
    serverless function and then to Google Gemini or OpenRouter.
-   **Free to run:** Use Gemini free keys with an OpenRouter free-model
    fallback; deploy on Vercel.
-   **Honest UI:** No fake reviews, fake metrics, or fake user counters.
    Avoid purple gradients, pill-shaped buttons, emoji icons, and heavy
    animation.
-   **Indonesian by default:** AI-generated content is requested in
    Bahasa Indonesia and must not invent facts absent from the source
    material.
-   **Mobile is first-class:** The responsive interface must support
    phone use, including folder navigation through a mobile drawer.
-   **Short study sessions:** Flashcards and quizzes are presented in
    sets of 10.

------------------------------------------------------------------------

## 2. Goals, Non-Goals, and Success Metrics

### 2.1 Goals

1.  Convert supported text-based PDFs into a complete study set without
    manual cleanup.
2.  Preserve study materials and learning progress across page reloads.
3.  Keep the application free to run and keep study data private to the
    user's browser.
4.  Make upload-to-first-flashcard fast enough for practical study use.
5.  Protect users from losing their only copy of study materials.

### 2.2 Non-Goals for the Next Release

The following are explicitly outside the next-release scope:

-   User accounts.
-   Cloud synchronization or cross-device sharing.
-   OCR for scanned PDFs.
-   Audio or video input.
-   Payments, advertising, or public growth features.

Optional OCR and cloud sync are listed as later roadmap items, not
next-release commitments.

### 2.3 Proposed Success Metrics

These are proposed targets from the PRD, not current measured results.

  -----------------------------------------------------------------------
  Metric                  Proposed target         Measurement
  ----------------------- ----------------------- -----------------------
  Upload to first         Under 90 seconds for a  Timestamps around
  flashcard (AI mode)     20-page PDF             `generateMaterial`

  Generation success rate At least 95% of uploads Count successful and
                          produce a valid study   failed upload-flow
                          set                     outcomes

  Flashcards per AI       At least 15             Count flashcards in
  upload                                          validated AI response

  Vocabulary mode         No fixed cap; at least  Manual test with a long
  capacity                500 rows parsed in      `.txt` list
                          under 5 seconds         

  Return study sessions   At least 3 per week per Local session counter;
                          active folder           planned for Phase 2

  Crash-free loads        100%, including         Manual test with
                          malformed saved data    malformed
                                                  `localStorage`
  -----------------------------------------------------------------------

Do not display these proposed targets as achieved metrics or public
counters.

------------------------------------------------------------------------

## 3. Users and Usage Context

The personas below are inferred in the PRD from the repository and
README, not from formal user research.

### 3.1 Subject Student --- Primary

-   Has lecture PDFs organized by course.
-   Studies on both phone and laptop.
-   Needs a quick way to create notes, flashcards, and quizzes.
-   Prefers short study sets of 10.

### 3.2 Language Learner

-   Uses vocabulary tables such as German--Indonesian word lists.
-   Needs every valid term--meaning row to become a flashcard.
-   Needs vocabulary mode to avoid AI limits.
-   Needs accurate meanings and quiz distractors.

### 3.3 Occasional Friend or Classmate

-   May access the app after being shown it by the author.
-   Needs immediate use without signing up.
-   Expects data to remain on their own device.

### 3.4 Usage Context

The interface must be responsive. Folder navigation uses a sidebar on
larger screens and a mobile drawer on smaller screens. Study sessions
are designed around sets of 10 flashcards or quiz questions.

------------------------------------------------------------------------

## 4. Scope and Priorities

Priority definitions:

-   **P0 --- Launch blocker:** Must be completed before launch.
-   **P1 --- Next release:** Study-quality and progress improvements
    after the launch gate.
-   **P2 --- Later:** Not required for the next release.

### 4.1 Existing Functionality --- Preserve and Regression-Test

  -----------------------------------------------------------------------
  Feature                             Baseline behavior
  ----------------------------------- -----------------------------------
  Folder organization                 Folders and subfolders, sidebar,
                                      and mobile drawer

  PDF upload                          Browser text extraction using
                                      pdf.js; maximum 60 pages and 60,000
                                      characters

  AI generation                       Generates title, summary, notes,
                                      flashcards, and quiz; validates
                                      output with Zod

  Provider fallback                   Tries Gemini keys 1--10, then up to
                                      3 OpenRouter free models

  Vocabulary mode                     Parses `.txt` `term \| meaning`
                                      rows or supported PDF tables
                                      without AI

  Flashcards                          Flip on click; shuffled sets of 10;
                                      reshuffle after final set

  Quiz                                Shuffled sets of 10; one question
                                      at a time; instant feedback and
                                      per-set score

  Cancellation                        Cancels processing and returns to
                                      idle without saving material

  Folder study views                  Combines materials in a folder into
                                      shared summary, notes, flashcards,
                                      and quiz; includes Sources tab
  -----------------------------------------------------------------------

Do not replace or regress these flows while implementing new
requirements.

### 4.2 P0 --- Required Before Launch

1.  Export all folders and materials to a JSON backup.
2.  Import and validate a JSON backup, merging without overwriting
    existing IDs.
3.  Rename and delete folders.
4.  Delete individual materials.
5.  Cascade folder deletion to its subfolders and materials after
    confirmation.
6.  Warn when extracted text exceeds the 60,000-character limit instead
    of silently truncating it.
7.  Handle `localStorage` capacity failures visibly and offer a
    data-export recovery path.
8.  Complete the launch checklist: privacy policy, terms, real favicon,
    custom domain, and end-to-end test with a real PDF.
9.  Fix design-rule violations: remove emoji folder icons/chips and
    pill-shaped buttons.

### 4.3 P1 --- Better Studying

1.  Render AI notes as formatted Markdown.
2.  Save per-card known/unknown status.
3.  Save quiz history.
4.  Allow wrong quiz answers to be replayed as their own set.
5.  Preserve progress after page reload.
6.  Detect duplicate uploads of the same file within one folder.
7.  Regenerate or edit a single flashcard or quiz question.

### 4.4 P2 --- Later

1.  Search across folders and materials.
2.  Spaced-repetition scheduling for flashcards.
3.  Optional OCR for scanned PDFs.
4.  Optional cloud synchronization.

------------------------------------------------------------------------

## 5. Information Architecture and Main User Flow

### 5.1 Main Navigation

The application includes:

-   A folder sidebar on larger screens.
-   A mobile drawer for folder navigation.
-   Folder and subfolder navigation.
-   A folder-level study workspace with:
    -   **Summary**
    -   **Notes**
    -   **Flashcards**
    -   **Quiz**
    -   **Sources**

The PRD does not prescribe additional navigation destinations or a
specific visual component library.

### 5.2 Main User Flow

1.  The user creates a folder, for example one per course.
2.  The user optionally creates a subfolder.
3.  The user selects a folder and chooses **Upload PDF**.
4.  The user selects a PDF. Vocabulary mode is a checkbox and also
    accepts `.txt`.
5.  The browser extracts PDF text.
6.  The application routes the content:
    -   Normal mode: send extracted text to the AI generation function.
    -   Vocabulary mode: parse term--meaning rows locally.
7.  Validate the result.
8.  Save the material to the selected folder.
9.  Open the folder's Summary tab.
10. The user studies through Notes, Flashcards, and Quiz.
11. If multiple materials exist in one folder, their study content is
    combined at read time.

### 5.3 Upload States

The upload flow should communicate its state clearly:

-   Idle / ready for file selection.
-   File selected and being validated.
-   Text extraction in progress.
-   AI generation or vocabulary parsing in progress.
-   Success and material saved.
-   Error with a readable explanation.
-   Cancelled and returned to idle.

Cancellation must abort the in-progress request and must not leave a
partially saved material.

------------------------------------------------------------------------

## 6. Functional Requirements

Requirements marked **Exists** are current behavior and must remain
working. **Partial** means the existing behavior must be completed.
**New** means implementation is required.

### FR-1 --- Create Folders and Subfolders

**Priority:** Existing

-   The user can create a top-level folder.
-   A new folder appears in the sidebar and becomes active.
-   The user can create a subfolder within a parent folder.
-   A subfolder appears as a chip in its parent and offers a back link.

**Acceptance criteria** - A newly created folder is visible in the
sidebar. - The new folder becomes the active selection. - A subfolder is
visibly associated with its parent. - The user can navigate back to its
parent.

### FR-2 --- Accept PDF Input in Normal Mode

**Priority:** Existing

-   Normal mode accepts PDF files.
-   Non-PDF files are rejected with a clear message.
-   PDF text is extracted in the browser, line by line, using Y position
    to preserve reading order.

**Acceptance criteria** - A valid PDF enters the extraction flow. - A
non-PDF file is rejected before generation. - Extracted text is passed
to the next processing step.

### FR-3 --- Reject Unreadable PDFs

**Priority:** Existing

-   A PDF with no extractable text is rejected.
-   The error explains that the file may contain scanned images and that
    OCR is not supported.

**Acceptance criteria** - A textless/scanned PDF does not produce an
empty study set. - The user receives a readable explanation that
mentions scanned images and lack of OCR.

### FR-4 --- Explain Text Truncation and Input Limits

**Priority:** Partial / P0

-   Refuse PDFs exceeding 60 pages.
-   Enforce the 60,000-character extraction limit.
-   If extracted text exceeds 60,000 characters, tell the user how much
    text was used.
-   Do not silently truncate without informing the user.

**Acceptance criteria** - A PDF over 60 pages is refused with a clear
message. - When extracted text exceeds 60,000 characters, the user is
told that the text was limited and how much was used. - The user is not
led to believe that the entire document was processed.

### FR-5 --- Generate a Study Set with AI

**Priority:** Existing

Normal mode must produce a validated object containing:

-   `title`
-   `summary`
-   `notes`
-   `flashcards`
-   `quiz`

Each flashcard contains `front` and `back`. Each quiz question contains
`question`, `options`, `correctIndex`, and `explanation`.

**Acceptance criteria** - The response includes a title, summary, notes,
at least one flashcard, and at least one quiz question. - `correctIndex`
points to a valid option. - Invalid AI output is rejected by schema
validation. - Invalid output produces a readable retry/error message
rather than crashing the app. - AI instructions require Bahasa Indonesia
by default and prohibit inventing facts not present in the source
text. - The PRD's proposed metric is at least 15 flashcards per AI
upload; measure this target rather than treating it as an existing
guarantee.

### FR-6 --- Fall Back Across AI Providers

**Priority:** Existing

-   Try configured Gemini keys in order, up to keys 1--10.
-   If Gemini attempts fail, try configured OpenRouter free models, up
    to 3.
-   Model names must be configurable using environment variables.

**Acceptance criteria** - Failure of one Gemini key causes the next
configured key to be tried. - After Gemini attempts fail, OpenRouter
fallback is attempted. - Return a 502 response with provider errors only
if all configured provider attempts fail. - Show a readable failure
message in the UI. - Keep model selection configurable through
`GEMINI_MODEL` and `OPENROUTER_MODELS`.

### FR-7 --- Vocabulary Mode

**Priority:** Existing

-   Vocabulary mode accepts `.txt` input with rows in `term | meaning`
    format.
-   It can also parse supported vocabulary tables in PDFs.
-   It must not call the AI generation endpoint.
-   Every valid term--meaning row becomes a flashcard.
-   Build a quiz only when there are at least 4 valid pairs.
-   Each vocabulary quiz question has 3 wrong options selected from
    other meanings.

**Acceptance criteria** - Each valid `term | meaning` line becomes one
card. - Vocabulary mode does not make a serverless AI request. - No
artificial AI card limit is applied. - A quiz is generated when at least
4 pairs exist. - Quiz distractors are drawn from other meanings. -
Parsing should be tested with at least 500 rows and a target runtime
under 5 seconds. - The PRD identifies that PDF table parsing may skip
rows for unsupported layouts; show a parsed-row count where possible and
recommend `.txt` for reliable input.

### FR-8 --- Cancel Processing

**Priority:** Existing

**Acceptance criteria** - The user can cancel an upload/generation in
progress. - Cancellation aborts the request. - The UI returns to idle. -
No material is saved from the cancelled operation.

### FR-9 --- Study Flashcards

**Priority:** Existing

-   Flashcards are shuffled.
-   Present cards in sets of 10.
-   A card flips on click.
-   Show the user's overall position in the deck.
-   Reshuffle after the final set.

**Acceptance criteria** - Cards appear in sets of 10 (the final set may
contain fewer if fewer remain). - Clicking a card reveals its reverse
side. - The interface shows overall progress/position. - Completing the
final set allows a reshuffled run.

### FR-10 --- Study the Quiz

**Priority:** Existing

-   Present one question at a time.
-   Shuffle quiz questions into sets of 10.
-   Lock options after the first answer.
-   Show correct and selected answers with distinct feedback colors.
-   Show the question explanation.
-   Show a score for each set.

**Acceptance criteria** - Only one question is presented at a time. - A
submitted answer cannot be changed for that question. - Correct and
selected answers are visually distinguishable. - The explanation appears
after answering. - A per-set score is available.

### FR-11 --- Back Up and Restore Data

**Priority:** New / P0

**Export** - Export all folders and materials into one downloadable JSON
file. - The backup must include the data needed to restore the folder
hierarchy and material content.

**Import** - Accept a JSON backup file. - Validate its structure before
changing saved data. - Merge imported data with existing data. - Do not
overwrite existing records with matching IDs.

**Acceptance criteria** - Export downloads one JSON file containing
folders and materials. - A valid exported file can be imported. -
Invalid JSON or invalid data is rejected with a readable error. - Import
merges records without overwriting existing IDs. - Import does not leave
the saved store partially corrupted if validation fails.

**Implementation note:** The PRD does not define a formal JSON schema or
conflict-resolution behavior beyond not overwriting existing IDs. Define
and document a versioned backup format during implementation without
changing the stated merge rule.

### FR-12 --- Rename and Delete Folders and Materials

**Priority:** New / P0

-   The user can rename folders.
-   The user can delete folders.
-   Folder deletion requires confirmation.
-   Deleting a folder also deletes its subfolders and their materials.
-   The user can delete an individual material.

**Acceptance criteria** - Rename updates the visible folder name and
persisted record. - Delete displays a confirmation step. - Confirming
folder deletion removes the folder, descendant subfolders, and
associated materials. - Cancelling the confirmation leaves data
unchanged. - Individual material deletion removes that material from its
folder. - No orphaned materials remain after cascade deletion.

### FR-13 --- Render Notes as Markdown

**Priority:** New / P1

-   AI notes are requested as Markdown.
-   Render headings, paragraphs, lists, and other supported Markdown
    formatting as formatted content instead of showing raw Markdown
    text.

**Acceptance criteria** - Markdown headings render as headings. -
Bulleted and numbered lists render as lists. - Line breaks and paragraph
structure remain readable. - Raw Markdown markers are not displayed when
they should be formatting. - Rendering untrusted AI-generated content
must not execute embedded HTML or scripts.

### FR-14 --- Remember Study Progress

**Priority:** New / P1

-   Each flashcard can be marked **known** or **unknown**.
-   Quiz history is persisted.
-   Wrong quiz answers can be replayed as their own study set.
-   Progress survives a page reload.

**Acceptance criteria** - The user can mark a card known or unknown. -
The selected status remains after reload. - Quiz attempts and scores are
retained. - Wrongly answered questions can be opened as a separate
review set. - Progress is associated with the relevant material/card or
question so it does not become ambiguous when folder content is
combined.

**Implementation note:** The PRD does not specify a detailed progress
data schema or quiz-history retention policy. Choose a minimal schema
compatible with the existing folder/material model and document it.

### FR-15 --- Handle Full Browser Storage

**Priority:** New / P0

-   Saving a material must handle `localStorage` quota/storage errors.
-   A failed save must be visible to the user.
-   Offer the JSON export/backup path from FR-11 as recovery.
-   Do not silently discard newly generated content.

**Acceptance criteria** - Simulate a storage quota failure during
save. - Show a clear error explaining that the material was not saved. -
Offer or direct the user to export existing data. - Do not report
success when persistence failed. - Keep existing saved data intact when
a new save fails, as far as the storage operation allows.

### FR-16 --- Detect Duplicate Uploads

**Priority:** New / P1

-   Detect duplicate uploads of the same file within one folder.

**Acceptance criteria** - Uploading the same file again to the same
folder is detected. - The user receives a clear duplicate indication
before creating an unintended duplicate material.

**Open implementation detail:** The PRD does not specify whether
duplicate detection uses file name, file content hash, or both. Prefer a
content-based identity if feasible, and document the chosen behavior.

### FR-17 --- Edit or Regenerate an Individual Study Item

**Priority:** New / P1

-   Allow a user to regenerate or edit one flashcard.
-   Allow a user to regenerate or edit one quiz question.
-   Do not require regenerating the entire study set to correct one
    item.

**Acceptance criteria** - A single flashcard can be edited or
regenerated without changing unrelated cards. - A single quiz question
can be edited or regenerated without changing unrelated questions. -
Updated content is validated and persisted. - Invalid edits/regeneration
results are rejected with a readable error.

**Open implementation detail:** The PRD does not define whether
single-item regeneration uses the AI endpoint or local editing only.
Keep this behavior explicit in implementation decisions.

### FR-18 --- Search Across Folders and Materials

**Priority:** P2

-   Provide search across folders and materials.

**Acceptance criteria:** To be specified when this later-phase feature
is scheduled. Search scope, fields, ranking, and result navigation are
not defined in the PRD.

### FR-19 --- Spaced Repetition

**Priority:** P2

-   Add a spaced-repetition schedule for flashcards.

**Acceptance criteria:** To be specified when this later-phase feature
is scheduled. The PRD does not prescribe a scheduling algorithm.

### FR-20 --- Optional OCR

**Priority:** P2

-   Consider optional OCR support for scanned PDFs.

**Acceptance criteria:** To be specified if OCR is approved for a later
release. OCR is explicitly a non-goal for the next release.

### FR-21 --- Optional Cloud Sync

**Priority:** P2

-   Consider optional cloud synchronization.

**Acceptance criteria:** To be specified if cloud sync is approved for a
later release. Accounts, sharing, and cloud sync are not part of the
next release.

------------------------------------------------------------------------

## 7. Data Model

### 7.1 Folder

A `Folder` contains:

  -----------------------------------------------------------------------
  Field                               Description
  ----------------------------------- -----------------------------------
  `id`                                Unique folder identifier

  `name`                              User-visible folder name

  `createdAt` (or equivalent)         Creation timestamp

  `parentId`                          Optional parent folder identifier;
                                      absent for a top-level folder
  -----------------------------------------------------------------------

The exact timestamp field naming should follow the existing repository
model.

### 7.2 MaterialSet

A `MaterialSet` belongs to one folder and contains:

  Field              Description
  ------------------ ------------------------------------
  `id`               Unique material identifier
  `folderId`         Owning folder identifier
  `title`            Material title
  `sourceFileName`   Original uploaded file name
  `summary`          Generated summary
  `notes`            Study notes, requested as Markdown
  `flashcards`       Array of `{ front, back }` cards
  `quiz`             Array of quiz question objects

A quiz question contains:

-   `question`
-   `options`
-   `correctIndex`
-   `explanation`

### 7.3 Folder-Level Study Content

A folder's deck and quiz are created by merging the content of its
materials at read time. The folder-level study view should not require
duplicating all material content into a second persisted copy.

### 7.4 New Data Requirements

The next release adds backup/restore and study progress. The
implementation must extend the existing model carefully:

-   Progress must be persistable and associated with stable item
    identities.
-   Quiz history must survive reload.
-   Backup export/import must include the data intended to be
    restorable.
-   Imported records must not overwrite existing IDs.
-   Folder deletion must remove descendant folders and their materials.

The PRD does not provide a complete schema for progress, history, backup
versioning, or duplicate-file identity. These details must be decided
during implementation and documented.

------------------------------------------------------------------------

## 8. Technical Architecture

### 8.1 Baseline Architecture

Soft Learning is a React single-page application plus one Vercel
serverless function. The serverless function exists to keep AI provider
keys out of the browser bundle.

**Browser application** - React - TypeScript - Vite - pdf.js for PDF
text extraction - Zod for validating generated responses -
`localStorage` for folders and materials

**Server** - Vercel serverless function at `api/generate.ts` - Calls
Gemini first, then OpenRouter fallback providers - Reads secrets from
server environment variables

### 8.2 Processing Paths

**Normal PDF mode**

1.  `UploadView` receives the PDF.
2.  `pdfExtract.ts` extracts text in the browser.
3.  The browser calls `api.ts`.
4.  The serverless endpoint `api/generate.ts` tries providers in order.
5.  The browser validates the response with Zod.
6.  Valid material is saved through `storage.ts` to `localStorage`.

**Vocabulary mode**

1.  `UploadView` receives `.txt` or a supported vocabulary PDF.
2.  `vocabParse.ts` parses term--meaning rows in the browser.
3.  Flashcards and (when at least four pairs exist) quiz questions are
    built locally.
4.  Material is saved through `storage.ts`.
5.  The AI endpoint is not called.

### 8.3 Architecture Constraints

-   The browser must never receive Gemini or OpenRouter API keys.
-   Provider keys must be read from server environment variables.
-   Study data remains in browser storage.
-   Only extracted PDF text required for generation is sent to the
    serverless function and AI provider.
-   Vocabulary mode must work without AI provider availability.
-   Generation must finish or fail with a readable message within the
    Vercel function's 60-second limit.
-   `GEMINI_MODEL` and `OPENROUTER_MODELS` remain configurable without
    code changes.

### 8.4 Environment Configuration

  -----------------------------------------------------------------------
  Variable                            Purpose
  ----------------------------------- -----------------------------------
  `GEMINI_MODEL`                      Configures the Gemini model name

  `OPENROUTER_MODELS`                 Configures the OpenRouter fallback
                                      model list

  Gemini key variables                Supply the configured Gemini API
                                      keys to the server function
  -----------------------------------------------------------------------

The PRD does not specify the exact names of each Gemini key environment
variable. Preserve the names already used by the repository.

------------------------------------------------------------------------

## 9. Non-Functional Requirements

### 9.1 Privacy

-   Study data is stored in browser `localStorage`.
-   Only extracted PDF text is sent to the generation function and
    onward to Google or OpenRouter for AI generation.
-   The privacy policy must disclose this data flow.
-   The upload interface should disclose that study text is sent to an
    AI provider when using normal mode.
-   Vocabulary mode does not send content to the AI endpoint.

### 9.2 Secret Management

-   API keys must remain server-side.
-   Read keys through `process.env` in `api/generate.ts`.
-   Never include keys in client-side source or built assets.

### 9.3 Reliability and Error Handling

-   Invalid AI output must not crash the app.
-   Corrupt saved data must not crash the app.
-   Preserve the safe empty fallback behavior in storage.
-   Storage quota failures must be visible and recoverable through
    export.
-   All errors shown to users should be understandable and actionable.

### 9.4 Performance and Limits

-   PDF limit: 60 pages.
-   Extracted text limit: 60,000 characters per upload.
-   Vocabulary mode target: at least 500 rows parsed in under 5 seconds.
-   Serverless generation must respect the 60-second function limit.
-   The PRD notes that browser `localStorage` often has a limit around 5
    MB; actual capacity varies by browser and environment. The app must
    handle quota errors rather than rely on a fixed available capacity.

### 9.5 Responsive Design and Accessibility

-   The application must work on phones and desktop browsers.
-   Folder navigation must remain usable through the mobile drawer.
-   Every action should be reachable by keyboard.
-   Text and controls must have readable contrast.
-   Keyboard accessibility and contrast require an audit; the PRD does
    not claim they are already fully verified.

### 9.6 Visual Design Constraints

-   Avoid purple gradients.
-   Avoid pill-shaped buttons.
-   Avoid emoji icons.
-   Avoid heavy animation.
-   Do not add fake reviews, fake metrics, or fake user counters.
-   Remove the existing emoji folder chip and `rounded-full` button
    violations identified by the PRD.
-   Keep the interface clear, responsive, and focused on studying.

### 9.7 Testing

The PRD reports that the repository currently has no automated tests.
Add automated coverage for at least:

-   Vocabulary parser.
-   Zod response schema.
-   Storage fallback and malformed saved data handling.

Also manually test: - PDF extraction and input limits. - Provider
fallback and all-provider failure. - Upload cancellation. -
Export/import and ID merge behavior. - Folder cascade deletion. -
Storage quota failure. - Progress persistence across reload. -
Responsive layout and keyboard navigation. - A complete end-to-end flow
using a real text-based PDF.

------------------------------------------------------------------------

## 10. Security, Abuse, and Product Risks

  -----------------------------------------------------------------------
  Risk                    Impact                  Required mitigation /
                                                  consideration
  ----------------------- ----------------------- -----------------------
  All data is in one      Clearing site data or   Implement JSON
  browser's               switching devices can   export/import and
  `localStorage`          erase all study sets    storage-full handling

  `/api/generate` is a    An exposed endpoint     Add a basic rate limit
  public endpoint with no could exhaust the       or origin check before
  rate limit or access    author's free AI quota  public launch
  check                                           

  Free AI quotas and      AI generation may fail  Keep multiple Gemini
  OpenRouter models can                           keys and configurable
  change or disappear                             OpenRouter models; show
                                                  clear errors; keep
                                                  vocabulary mode
                                                  independent of AI

  Default Gemini model    Gemini calls fail until Check provider model
  may be retired          configuration is        availability before
                          updated                 launch; use
                                                  `GEMINI_MODEL` override

  AI may create incorrect User may memorize       Prompt against invented
  cards or quiz answers   incorrect information   facts; P1
                                                  editing/regeneration
                                                  lets users correct
                                                  individual items

  Study text is sent to   Users may not expect    Explain this on the
  Google or OpenRouter    external processing     privacy page and near
                                                  the upload action

  Vocabulary PDF parser   Rows may be skipped     Show parsed row counts
  may not support every   silently                where possible and
  table layout                                    recommend `.txt` format
  -----------------------------------------------------------------------

### 10.1 Public Endpoint Protection

Before public launch, assess and implement basic protection for
`/api/generate`, such as rate limiting or origin checks. The exact
mechanism is not prescribed by the PRD. Do not expose provider keys as a
substitute for endpoint protection.

------------------------------------------------------------------------

## 11. Launch Checklist and Release Gates

### 11.1 P0 Launch Gate

The launch gate must not pass until all P0 requirements are complete:

-   [ ] Export all folders and materials to JSON.
-   [ ] Import and validate JSON backups without overwriting existing
    IDs.
-   [ ] Rename folders.
-   [ ] Delete folders with confirmation and cascade cleanup.
-   [ ] Delete individual materials.
-   [ ] Warn about the 60,000-character extraction limit.
-   [ ] Handle `localStorage` quota failures and provide export
    recovery.
-   [ ] Add a privacy policy page.
-   [ ] Add a terms page.
-   [ ] Add a real favicon.
-   [ ] Configure a custom domain.
-   [ ] Complete an end-to-end test using a real PDF.
-   [ ] Remove emoji folder icons/chips.
-   [ ] Replace pill-shaped buttons that violate the design rules.
-   [ ] Assess basic rate limiting or origin protection for the public
    generation endpoint.
-   [ ] Verify AI model configuration and provider fallback.

### 11.2 P1 Release Gate

Before considering the P1 study improvements complete:

-   [ ] Notes render as Markdown.
-   [ ] Flashcard known/unknown status persists.
-   [ ] Quiz history persists.
-   [ ] Wrong-answer review set works.
-   [ ] Progress survives reload.
-   [ ] Duplicate uploads in the same folder are detected.
-   [ ] A single flashcard can be edited or regenerated.
-   [ ] A single quiz question can be edited or regenerated.

### 11.3 P2 Later Roadmap

-   [ ] Search across folders and materials.
-   [ ] Spaced repetition.
-   [ ] Optional OCR for scanned PDFs.
-   [ ] Optional cloud sync.

The phases are priority-ordered, not date-based. Each release gate must
pass before the next phase starts.

------------------------------------------------------------------------

## 12. Open Questions and Decisions Required

The PRD leaves the following questions unresolved. Do not silently
assume an answer.

1.  **Product audience:** Will Soft Learning remain personal-only, or
    will other people use it? This affects the necessity and scope of
    privacy, terms, and abuse protection.
2.  **Cross-device use:** Is manual export/import sufficient, or is
    phone-to-laptop synchronization required?
3.  **AI output language:** Should users be able to select the AI output
    language? The current prompt fixes it to Bahasa Indonesia.
4.  **Custom domain:** Which custom domain will be used for launch?
5.  **Backup format:** What exact versioned JSON schema should
    export/import use?
6.  **Import conflicts:** Beyond not overwriting existing IDs, should
    duplicate records be skipped, renamed, or reported in an import
    summary?
7.  **Duplicate detection:** Should identity be based on file content,
    file name, or both?
8.  **Study progress schema:** What stable identifiers and history
    retention policy should be used?
9.  **Single-item regeneration:** Should regenerating one item call the
    AI endpoint, or should the first implementation provide manual
    editing only?
10. **Vocabulary PDF parsing:** Which table layouts must be supported,
    and how should skipped rows be reported?

Resolve decisions that block P0 work before implementing the affected
behavior. Later-phase questions can remain open until those features are
scheduled.

------------------------------------------------------------------------

## 13. Implementation Guidance for AI Coding Agents

Use this specification as the source of truth for the next release.

1.  **Inspect the existing repository before changing code.** Confirm
    the actual file structure, data types, routes, components, storage
    behavior, and environment variable names.
2.  **Preserve working behavior.** Requirements marked Existing are
    regression criteria, not invitations to rewrite the feature.
3.  **Implement by priority.** Complete P0 launch blockers first, then
    P1 study improvements, then P2 roadmap items only when explicitly
    requested.
4.  **Keep the architecture local-first.** Do not add accounts, a
    backend database, cloud sync, or sharing as part of the next
    release.
5.  **Keep AI secrets server-side.** Never move provider keys into
    browser code.
6.  **Keep vocabulary mode offline from AI.** Parsing and quiz
    construction must remain client-side.
7.  **Validate external and persisted data.** Validate AI responses,
    imported backups, and stored data; handle malformed input without
    crashing.
8.  **Make failures visible.** Do not silently truncate text, drop rows,
    lose generated material, or claim a save succeeded when storage
    rejected it.
9.  **Protect existing data.** Import must not overwrite existing IDs;
    folder deletion must clean up descendants and materials; failed
    storage writes must not silently destroy existing data.
10. **Test each requirement.** Add automated tests for parser, schema,
    and storage behavior, and manually verify the complete user journey.
11. **Respect the visual constraints.** No purple gradients, pill
    buttons, emoji icons, or heavy animation.
12. **Document unresolved choices.** If implementation requires a
    decision not defined here, state the assumption and keep it minimal
    rather than expanding scope.

### Definition of Done

A change is complete when:

-   It meets the relevant acceptance criteria in this specification.
-   Existing features continue to work.
-   Loading, empty, success, cancellation, and error states are handled
    where applicable.
-   Persisted data remains valid and survives reload when required.
-   The relevant automated or manual tests pass.
-   No out-of-scope product or architecture changes have been
    introduced.

------------------------------------------------------------------------

## 14. Source Traceability

This specification is derived from the supplied **PRD Soft Learning**
(10 pages, December 1, 2026).

  Specification section                       PRD source
  ------------------------------------------- ------------------------
  Product overview and principles             Section 1, page 1
  Goals, non-goals, metrics                   Section 2, pages 1--2
  Personas and usage context                  Section 3, pages 2--3
  Feature inventory and priorities            Section 4, pages 3--4
  Main flow and FR-1 to FR-15                 Section 5, pages 4--6
  Architecture, data model, privacy, limits   Section 6, pages 6--8
  Roadmap, risks, open questions              Section 7, pages 8--10

**Source fidelity note:** Where the PRD does not define implementation
details (for example, backup schema versioning, duplicate identity,
progress schema, or search behavior), this specification marks them as
open decisions instead of presenting invented details as agreed
requirements.
