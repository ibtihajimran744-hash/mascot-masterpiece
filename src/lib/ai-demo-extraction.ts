/**
 * Client-side document text extraction for the Zorbi AI Gamified Learning Demo.
 *
 * Supported formats: PDF, DOCX, PPTX, JPG, JPEG, PNG.
 * - PDF / DOCX / PPTX: extract text client-side (no upload needed).
 * - Images (JPG/JPEG/PNG): return the File for server-side OCR via Gemini vision.
 */

import mammoth from "mammoth";
import JSZip from "jszip";
import * as pdfjs from "pdfjs-dist";

// pdfjs-dist worker: point to the bundled worker script.
pdfjs.GlobalWorkerOptions.workerSrc = `pdfjs-dist/build/pdf.worker.min.mjs`;

export interface ExtractionResult {
  success: boolean;
  text: string;
  summary?: string;
  error?: string;
  isImage: boolean;
  imageDataUrl?: string;
}

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const ACCEPTED_EXTENSIONS: readonly string[] = ["pdf", "docx", "pptx", "jpg", "jpeg", "png"];

/** Validate the file and return a short label. */
export function validateFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is 10 MB.`;
  }

  const extRaw = file.name.split(".").pop()?.toLowerCase();
  if (!extRaw || !ACCEPTED_EXTENSIONS.includes(extRaw)) {
    return `Unsupported file type "${extRaw ?? "unknown"}". Supported: ${ACCEPTED_EXTENSIONS.join(", ")}.`;
  }

  // MIME sanity check for images (some browsers misreport).
  if (["jpg", "jpeg", "png"].includes(extRaw)) {
    if (!file.type.startsWith("image/")) {
      return `The file does not appear to be a valid image.`;
    }
  }

  return null;
}

/** Extract text from a PDF file using pdfjs-dist. */
async function extractPdfText(file: File): Promise<ExtractionResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

    let fullText = "";
    const maxPages = 20; // limit to keep extraction fast
    const pagesToProcess = Math.min(pdf.numPages, maxPages);

    for (let i = 1; i <= pagesToProcess; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => (item as any).str ?? "")
        .join(" ");
      fullText += pageText + "\n";
    }

    if (fullText.trim().length === 0) {
      return {
        success: false,
        text: "",
        error: "No readable text was found in this PDF. It may be a scanned image. Try uploading the PDF as an image, or a different file.",
        isImage: false,
      };
    }

    return {
      success: true,
      text: fullText.slice(0, 12_000),
      summary: `PDF document: ${pdf.numPages} page(s), ${fullText.trim().length} characters extracted.`,
      isImage: false,
    };
  } catch (err) {
    return {
      success: false,
      text: "",
      error: err instanceof Error ? err.message : "Failed to read the PDF.",
      isImage: false,
    };
  }
}

/** Extract text from a DOCX file using mammoth. */
async function extractDocxText(file: File): Promise<ExtractionResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToHtml({ arrayBuffer });

    // Strip HTML tags to get plain text.
    const text = result.value
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();

    if (text.length === 0) {
      return {
        success: false,
        text: "",
        error: "No readable text was found in this DOCX file.",
        isImage: false,
      };
    }

    return {
      success: true,
      text: text.slice(0, 12_000),
      summary: `DOCX document: ${text.length} characters extracted.`,
      isImage: false,
    };
  } catch (err) {
    return {
      success: false,
      text: "",
      error: err instanceof Error ? err.message : "Failed to read the DOCX file.",
      isImage: false,
    };
  }
}

/** Extract text from a PPTX file by unzipping and reading slide XML. */
async function extractPptxText(file: File): Promise<ExtractionResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);

    // Collect text from all slide XML files.
    const slideFiles = Object.keys(zip.files).filter((name) =>
      name.match(/^ppt\/slides\/slide\d+\.xml$/),
    );

    let fullText = "";
    for (const slidePath of slideFiles) {
      const xml = await zip.file(slidePath)?.async("string") ?? "";
      if (!xml) continue;
      // Extract text from <a:t> elements.
      const textMatches = xml.match(/<a:t[^>]*>([^<]*)<\/a:t>/g);
      if (textMatches) {
        const slideText = textMatches
          .map((m) => m.replace(/<a:t[^>]*>([^<]*)<\/a:t>/, "$1"))
          .join(" ");
        fullText += slideText + "\n";
      }
    }

    // Also try to get title from presentation XML.
    const presFile = zip.file("ppt/presentation.xml");
    if (presFile) {
      const presXml = await presFile.async("string");
      const titleMatch = presXml.match(/<p:titleVal>([^<]*)<\/p:titleVal>/);
      // Not critical; just append if present.
    }

    if (fullText.trim().length === 0) {
      // Fallback: try drawing XML and notes.
      const allTextFiles = Object.keys(zip.files).filter((name) =>
        name.match(/\.xml$/) && name.includes("slide"),
      );
      for (const xf of allTextFiles) {
        const xml = await zip.file(xf)?.async("string");
        if (!xml) continue;
        const matches = xml.match(/<a:t[^>]*>([^<]*)<\/a:t>/g);
        if (matches) {
          const t = matches
            .map((m) => m.replace(/<a:t[^>]*>([^<]*)<\/a:t>/, "$1"))
            .join(" ");
          fullText += t + "\n";
        }
      }
    }

    if (fullText.trim().length === 0) {
      return {
        success: false,
        text: "",
        error: "No readable text was found in this PPTX file.",
        isImage: false,
      };
    }

    return {
      success: true,
      text: fullText.slice(0, 12_000),
      summary: `PPTX presentation: ${slideFiles.length} slide(s), ${fullText.trim().length} characters extracted.`,
      isImage: false,
    };
  } catch (err) {
    return {
      success: false,
      text: "",
      error: err instanceof Error ? err.message : "Failed to read the PPTX file.",
      isImage: false,
    };
  }
}

/** Read an image file as a data URL for server-side OCR. */
function imageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result);
    };
    reader.onerror = () => reject(new Error("Failed to read the image."));
    reader.readAsDataURL(file);
  });
}

/** Main extraction entry point. Returns text for document formats, or an
 * image data URL for image formats (which needs server-side OCR). */
export async function extractContent(file: File): Promise<ExtractionResult> {
  const validationError = validateFile(file);
  if (validationError) {
    return { success: false, text: "", error: validationError, isImage: false };
  }

  const ext = file.name.split(".").pop()?.toLowerCase();

  if (ext === "pdf") {
    return extractPdfText(file);
  }
  if (ext === "docx") {
    return extractDocxText(file);
  }
  if (ext === "pptx") {
    return extractPptxText(file);
  }

  // Images: JPEG, JPG, PNG — send to server for OCR.
  if (["jpg", "jpeg", "png"].includes(ext ?? "")) {
    try {
      const dataUrl = await imageToDataUrl(file);
      return {
        success: true,
        text: "",
        isImage: true,
        imageDataUrl: dataUrl,
        summary: `Image file (${(file.size / 1024).toFixed(1)} KB) ready for OCR.`,
      };
    } catch (err) {
      return {
        success: false,
        text: "",
        error: err instanceof Error ? err.message : "Failed to read the image.",
        isImage: false,
      };
    }
  }

  return { success: false, text: "", error: "Unsupported file type.", isImage: false };
}
