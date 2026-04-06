import { Workflow, BrandConfig } from '../types/workflow';

/**
 * Worker Controller
 *
 * Manages the background Operation Worker for zero-jank exports.
 * Uses correlation IDs so concurrent export calls don't cross-wire.
 */

let workerInstance: Worker | null = null;

// Map of correlationId -> { resolve, reject }
const pendingTasks = new Map<string, { resolve: (v: any) => void; reject: (e: any) => void }>();

function getWorker(): Worker {
  if (!workerInstance) {
    workerInstance = new Worker(new URL('../workers/operation-worker.ts', import.meta.url), {
      type: 'module'
    });

    workerInstance.addEventListener('message', (e: MessageEvent) => {
      const { correlationId, result, error } = e.data;
      const pending = pendingTasks.get(correlationId);
      if (!pending) return;
      pendingTasks.delete(correlationId);
      if (error) pending.reject(new Error(error));
      else pending.resolve(result);
    });

    workerInstance.addEventListener('error', (e: ErrorEvent) => {
      // Reject all pending on fatal worker error
      pendingTasks.forEach(({ reject }) => reject(new Error(e.message)));
      pendingTasks.clear();
      workerInstance = null; // allow re-init on next call
    });
  }
  return workerInstance;
}

export const WorkerController = {
  async runTask(type: string, data: any): Promise<any> {
    const worker = getWorker();
    const correlationId = crypto.randomUUID();

    return new Promise((resolve, reject) => {
      pendingTasks.set(correlationId, { resolve, reject });
      worker.postMessage({ type, correlationId, ...data });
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
