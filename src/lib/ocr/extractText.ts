import type { ExtractionProgress } from "@/types/vault";

/**
 * Creates a small JPEG preview data URL for image files so cards render cleanly offline
 * without holding full-resolution blobs in React state.
 */
export async function createImageThumbnail(
  file: Blob,
  maxWidth = 360
): Promise<string | undefined> {
  if (!file.type.startsWith("image/") || typeof window === "undefined") {
    return undefined;
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / (img.width || maxWidth));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      } catch {
        resolve(undefined);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    img.src = url;
  });
}

/**
 * Extracts text from a PDF completely client-side using pdfjs-dist.
 * If the PDF is a scanned image PDF with no embedded text layer, renders the first
 * page to a canvas and runs client-side Tesseract.js OCR on it.
 */
async function extractTextFromPdf(
  file: File,
  onProgress?: (progress: ExtractionProgress) => void
): Promise<string> {
  onProgress?.({
    stage: "pdf-text",
    progress: 15,
    message: "Loading PDF text extractor locally…",
  });

  const pdfjs = await import("pdfjs-dist");
  // Use matching CDN worker for pdfjs-dist so Next.js/Capacitor builds require zero extra copy steps
  if (typeof window !== "undefined" && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  }

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const maxPages = Math.min(pdf.numPages, 6);
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean);
    pageTexts.push(strings.join(" "));
    onProgress?.({
      stage: "pdf-text",
      progress: 20 + Math.round((pageNum / maxPages) * 45),
      message: `Reading PDF page ${pageNum} of ${maxPages}…`,
    });
  }

  const combined = pageTexts.join("\n").trim();

  // Scanned PDF fallback: render page 1 to canvas and run Tesseract OCR
  if (combined.length < 25 && typeof document !== "undefined") {
    onProgress?.({
      stage: "ocr",
      progress: 55,
      message: "Scanned PDF detected — running on-device OCR…",
    });
    const firstPage = await pdf.getPage(1);
    const viewport = firstPage.getViewport({ scale: 1.8 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const context = canvas.getContext("2d");
    if (context) {
      await firstPage.render({ canvasContext: context, viewport }).promise;
      const ocrText = await runTesseractOcr(canvas, onProgress);
      return ocrText;
    }
  }

  return combined;
}

/**
 * Runs client-side OCR via Tesseract.js inside the browser/WebView.
 */
async function runTesseractOcr(
  imageInput: File | Blob | HTMLCanvasElement,
  onProgress?: (progress: ExtractionProgress) => void
): Promise<string> {
  onProgress?.({
    stage: "ocr",
    progress: 20,
    message: "Starting on-device Tesseract OCR…",
  });

  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (msg) => {
      if (msg.status === "recognizing text" && typeof msg.progress === "number") {
        onProgress?.({
          stage: "ocr",
          progress: 25 + Math.round(msg.progress * 55),
          message: `Scanning text on device (${Math.round(msg.progress * 100)}%)…`,
        });
      }
    },
  });

  try {
    const result = await worker.recognize(imageInput);
    return result.data.text.trim();
  } finally {
    await worker.terminate();
  }
}

/**
 * Unified client-side extractor for PDFs, images, and plain text files.
 * Zero server upload: the binary file never leaves the user's device.
 */
export async function extractDocumentTextClient(
  file: File,
  onProgress?: (progress: ExtractionProgress) => void
): Promise<string> {
  onProgress?.({
    stage: "reading",
    progress: 5,
    message: "Preparing local file…",
  });

  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return extractTextFromPdf(file, onProgress);
  }

  if (file.type.startsWith("image/")) {
    return runTesseractOcr(file, onProgress);
  }

  if (file.type.startsWith("text/")) {
    return (await file.text()).trim();
  }

  throw new Error("Unsupported file type. Please upload a PDF or image (JPG, PNG, WebP).");
}
