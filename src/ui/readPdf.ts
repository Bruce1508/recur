import { detect } from "../core/detect";
import { normalize } from "../core/normalize/normalize";
import { parse } from "../core/parse/parse";
import type { ParsedStatement, RawDocument } from "../core/types";
import { retryable } from "./retryable";

// Fetched when the app loads, not on the first PDF, so a PDF still opens after the network drops
// (AC-5). The dynamic import keeps pdf.js out of the first paint. A rejected import is not kept:
// the next file imports again.
const loadPdfModule = retryable(() => import("../pdf/extract"));
loadPdfModule().catch(() => {});

/** A parse outcome plus the extracted text, kept so a failed or odd file can be reported. */
export type PdfRead =
  | { ok: true; statement: ParsedStatement; doc: RawDocument }
  | { ok: false; reason: string; doc?: RawDocument };

/** PDF bytes -> a parsed statement, or a reason; `doc` is set whenever extraction worked. */
export async function readPdf(bytes: Uint8Array): Promise<PdfRead> {
  const { extractPdf } = await loadPdfModule();
  const extracted = await extractPdf(bytes);
  if (!extracted.ok) return extracted;
  const { doc: raw } = extracted;
  const doc = normalize(raw);
  const profile = detect(doc);
  if (!profile)
    return {
      ok: false,
      reason: "unsupported format: this kind of statement cannot be read yet",
      doc: raw,
    };
  return { ...parse(doc, profile), doc: raw };
}
