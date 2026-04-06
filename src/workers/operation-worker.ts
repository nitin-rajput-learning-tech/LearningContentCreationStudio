import { Workflow, BrandConfig } from '../types/workflow';
import { generatePdfExport } from '../lib/enterprise-pdf-hub';
import { OfficeExporter } from '../lib/office-exporter';

/**
 * Operation Worker
 *
 * Offloads CPU-heavy tasks:
 * 1. PDF Generation
 * 2. Word (.docx) Generation
 * 3. PowerPoint (.pptx) Generation
 *
 * Each message must include a correlationId that is echoed back
 * so WorkerController can route the response to the correct caller.
 */

self.onmessage = async (e: MessageEvent) => {
  const { type, correlationId, workflow, brand, options } = e.data;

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
      self.postMessage({ correlationId, result });
    }
  } catch (err: any) {
    self.postMessage({ correlationId, error: err.message });
  }
};
