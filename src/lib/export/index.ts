import { Workflow, BrandConfig } from '../../types/workflow';
import { generateHtmlExport } from './html';
import { generateMarkdownExport } from './markdown';
import { generatePdfExport } from '../enterprise-pdf-hub';
import { generateScormExport } from './scorm';
import { generateWordExport } from './word';
import { generatePlaywrightScript } from './rpa';

import { QuizExporter } from './quiz-exporter';

export async function runExport(workflow: Workflow, brand: BrandConfig, format: 'html' | 'md' | 'pdf' | 'scorm' | 'docx' | 'playwright' | 'quizlet', options: any = {}) {
  let blob: Blob;
  let filename = `${workflow.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;

  switch (format) {
    case 'html':
      const htmlString = generateHtmlExport(workflow, brand, options);
      blob = new Blob([htmlString], { type: 'text/html' });
      filename += '.html';
      break;
    case 'md':
      blob = await generateMarkdownExport(workflow);
      filename += '.zip';
      break;
    case 'pdf':
      blob = await generatePdfExport(workflow, brand, options);
      filename += '.pdf';
      break;
    case 'scorm':
      blob = await generateScormExport(workflow, brand, options);
      filename += '_scorm.zip';
      break;
    case 'docx':
      blob = await generateWordExport(workflow, brand);
      filename += '.docx';
      break;
    case 'playwright':
      const script = generatePlaywrightScript(workflow);
      blob = new Blob([script], { type: 'text/javascript' });
      filename += '_playwright.js';
      break;
    case 'quizlet':
      blob = QuizExporter.toQuizletCsv(workflow);
      filename += '_quizlet.csv';
      break;
    default:
      throw new Error(`Unsupported format: ${format}`);
  }

  // Trigger download
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
