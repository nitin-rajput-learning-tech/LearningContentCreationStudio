import { createWorker } from 'tesseract.js';

/**
 * Platinum OCR Intelligence
 * Vision-Scan screenshots to auto-write SOP steps.
 */

export const OcrService = {
  /**
   * Scans a base64 image and extracts text with progress tracking.
   */
  async scan(dataUrl: string, onProgress?: (status: string, p: number) => void): Promise<string> {
    const worker = await createWorker('eng', 1, {
      logger: m => {
        if (onProgress) {
          const p = typeof m.progress === 'number' ? Math.round(m.progress * 100) : 0;
          onProgress(m.status, p);
        }
      }
    });
    
    try {
      const { data: { text } } = await worker.recognize(dataUrl);
      return text.trim();
    } finally {
      await worker.terminate();
    }
  },

  /**
   * Identifies the 'Major Title' from an OCR result.
   */
  async identifyTitle(ocrText: string): Promise<string> {
    const lines = ocrText.split('\n').filter(l => l.trim().length > 0);
    return lines[0] || "Detected Step";
  }
};
