import * as pdfjsLib from "pdfjs-dist";
// Vite serves the worker as a URL via the ?url suffix.
import workerSrc from "pdfjs-dist/build/pdf.worker.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

const MAX_PAGES = 60;
const MAX_CHARS = 60_000;

export class PdfTooLargeError extends Error {}

/**
 * Extracts plain text from a PDF file entirely in the browser.
 * Caps page count and character count so a huge PDF doesn't blow up
 * the AI request (and its cost).
 */
export async function extractPdfText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

  if (pdf.numPages > MAX_PAGES) {
    throw new PdfTooLargeError(
      `PDF ini punya ${pdf.numPages} halaman. Batas saat ini ${MAX_PAGES} halaman per upload.`
    );
  }

  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    text += pageText + "\n\n";

    if (text.length > MAX_CHARS) {
      text = text.slice(0, MAX_CHARS);
      break;
    }
  }

  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw new Error(
      "Tidak ada teks yang bisa dibaca dari PDF ini. Kemungkinan file hasil scan gambar tanpa OCR."
    );
  }

  return trimmed;
}
