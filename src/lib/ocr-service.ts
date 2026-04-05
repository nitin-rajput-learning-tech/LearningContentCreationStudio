import { createWorker } from 'tesseract.js';

/**
 * Platinum OCR Intelligence
 * Vision-Scan screenshots to auto-write SOP steps.
 */

export const OcrService = {
  /**
   * Scans a base64 image and extracts text.
   */
  async scan(dataUrl: string): Promise<string> {
    const worker = await createWorker('eng');
    const { data: { text } } = await worker.recognize(dataUrl);
    await worker.terminate();
    return text.trim();
  },

  /**
   * Identifies the 'Major Title' from an OCR result (largest likely block).
   */
  async identifyTitle(ocrText: string): Promise<string> {
    const lines = ocrText.split('\n').filter(l => l.trim().length > 0);
    // Simple logic: First non-empty line or most prominent
    return lines[0] || "Detected Step";
  }
};
