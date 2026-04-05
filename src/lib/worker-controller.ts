import { Workflow, BrandConfig } from '../types/workflow';

/**
 * Performance Hacker: Worker Controller (Phase 21)
 * 
 * Manages the background Operation Worker for zero-jank exports.
 */

let workerInstance: Worker | null = null;

export const WorkerController = {
  init() {
    if (!workerInstance) {
      // Use Vite's special import.meta.url for correct worker resolution
      workerInstance = new Worker(new URL('../workers/operation-worker.ts', import.meta.url), {
        type: 'module'
      });
    }
  },

  async runTask(type: string, data: any): Promise<any> {
    this.init();
    return new Promise((resolve, reject) => {
      if (!workerInstance) return reject('Worker failed to initialize.');

      const handler = (e: MessageEvent) => {
        workerInstance!.removeEventListener('message', handler);
        if (e.data.error) reject(new Error(e.data.error));
        else resolve(e.data.result);
      };

      workerInstance.addEventListener('message', handler);
      workerInstance.postMessage({ type, ...data });
    });
  },

  async generatePdf(workflow: Workflow, brand: BrandConfig, options: any): Promise<Blob> {
     return this.runTask('GENERATE_PDF', { workflow, brand, options });
  },

  async generateDocx(workflow: Workflow): Promise<Blob> {
     return this.runTask('GENERATE_DOCX', { workflow });
  },

  async generatePptx(workflow: Workflow): Promise<Blob> {
     return this.runTask('GENERATE_PPTX', { workflow });
  }
};
