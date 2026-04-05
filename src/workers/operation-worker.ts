import { Workflow, BrandConfig } from '../types/workflow';
import { generatePdfExport } from '../lib/enterprise-pdf-hub';
import { OfficeExporter } from '../lib/office-exporter';

/**
 * Operation Worker (Phase 21 - Hacker Performance)
 * 
 * Offloads all CPU-heavy tasks:
 * 1. PDF Generation
 * 2. Word (.docx) Generation
 * 3. PowerPoint (.pptx) Generation
 * 
 * Note: Since this is a Vite-built ESM worker, we can import 
 * our existing enterprise logic directly.
 */

self.onmessage = async (e: MessageEvent) => {
  const { type, workflow, brand, options } = e.data;

  try {
    let result: Blob | null = null;

    switch (type) {
      case 'GENERATE_PDF':
        result = await generatePdfExport(workflow as Workflow, brand as BrandConfig, options);
        break;
      case 'GENERATE_DOCX':
        result = await OfficeExporter.toWord(workflow as Workflow);
        break;
      case 'GENERATE_PPTX':
        result = await OfficeExporter.toPowerPoint(workflow as Workflow);
        break;
      default:
        throw new Error(`Unknown task type: ${type}`);
    }

    if (result) {
      // Transfer the result back to the main thread
      self.postMessage({ result });
    }
  } catch (err: any) {
    self.postMessage({ error: err.message });
  }
};
