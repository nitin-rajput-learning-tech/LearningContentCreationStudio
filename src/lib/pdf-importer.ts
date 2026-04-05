import * as pdfjsLib from 'pdfjs-dist';
import { Workflow, Step } from '../types/workflow';

// Configure worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export async function importPdfAsWorkflow(file: File): Promise<Workflow> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  
  const workflowId = crypto.randomUUID();
  const steps: Step[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 }); // High res
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: context, viewport }).promise;
    
    const dataUrl = canvas.toDataURL('image/png');
    
    steps.push({
      id: crypto.randomUUID(),
      order: i,
      type: 'custom',
      title: `Page ${i}`,
      description: '',
      screenshotDataUrl: dataUrl
    });
  }

  const workflow: Workflow = {
    id: workflowId,
    title: file.name.replace('.pdf', ''),
    description: `Imported from PDF: ${file.name}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    status: 'editing',
    steps,
    tags: ['pdf-import']
  };

  return workflow;
}
