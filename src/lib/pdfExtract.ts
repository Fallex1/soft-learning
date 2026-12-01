import * as pdfjsLib from "pdfjs-dist";
// Vite serves the worker as a URL via the ?url suffix.
import workerSrc from "pdfjs-dist/build/pdf.worker.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

const MAX_PAGES = 60;
const MAX_CHARS = 60_000;

export { MAX_CHARS, MAX_PAGES };

export class PdfTooLargeError extends Error {}

/** Groups a page's text items into visual lines using their Y position,
 * instead of flattening everything into one blob. This is what lets
 * table rows (like vocab lists) be parsed line-by-line later. */
async function getPageLines(page: pdfjsLib.PDFPageProxy): Promise<string[]> {
  const content = await page.getTextContent();
  const lines: string[] = [];
  let currentLine = "";
  let lastY: number | null = null;

  for (const item of content.items) {
    if (!("str" in item)) continue;
    const y = item.transform[5];

    if (lastY !== null && Math.abs(y - lastY) > 2 && currentLine.trim()) {
      lines.push(currentLine.trim());
      currentLine = "";
    }

    currentLine += item.str + " ";
    lastY = y;
  }

  if (currentLine.trim()) lines.push(currentLine.trim());
  return lines;
}

async function loadPdf(file: File) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

  if (pdf.numPages > MAX_PAGES) {
    throw new PdfTooLargeError(
      `PDF ini punya ${pdf.numPages} halaman. Batas saat ini ${MAX_PAGES} halaman per upload.`
    );
  }
  return pdf;
}

export interface PdfExtractionResult {
  text: string;
  truncated: boolean;
  originalLength: number;
}

/** Plain text, for feeding to the AI (summary/notes/free-form flashcards). */
export async function extractPdfText(file: File): Promise<PdfExtractionResult> {
  const pdf = await loadPdf(file);

  let text = "";
  let originalLength = 0;
  let truncated = false;

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const lines = await getPageLines(page);
    const pageText = lines.join("\n") + "\n\n";
    originalLength += pageText.length;
    text += pageText;

    if (text.length > MAX_CHARS) {
      text = text.slice(0, MAX_CHARS);
      truncated = true;
      break;
    }
  }

  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw new Error(
      "Tidak ada teks yang bisa dibaca dari PDF ini. Kemungkinan file hasil scan gambar tanpa OCR."
    );
  }
  return { text: trimmed, truncated, originalLength };
}

/** Line-by-line text, for parsing structured tables (vocab list mode)
 * without going through the AI at all. */
export async function extractPdfLines(file: File): Promise<string[]> {
  const pdf = await loadPdf(file);

  const allLines: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const lines = await getPageLines(page);
    allLines.push(...lines);
  }

  if (allLines.length === 0) {
    throw new Error(
      "Tidak ada teks yang bisa dibaca dari PDF ini. Kemungkinan file hasil scan gambar tanpa OCR."
    );
  }
  return allLines;
}
