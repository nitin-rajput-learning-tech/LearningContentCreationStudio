import JSZip from 'jszip';
import { Workflow } from '../../types/workflow';

export async function generateMarkdownExport(workflow: Workflow): Promise<Blob> {
  const zip = new JSZip();
  let mdContent = `# ${workflow.title}\n\n`;
  if (workflow.description) {
    mdContent += `${workflow.description}\n\n`;
  }

  const screenshotsFolder = zip.folder('screenshots');

  workflow.steps.forEach((step, index) => {
    mdContent += `## ${index + 1}. ${step.title}\n\n`;
    if (step.description) {
      mdContent += `${step.description}\n\n`;
    }
    
    if (step.screenshotDataUrl && screenshotsFolder) {
      // Extract base64 part
      const base64Data = step.screenshotDataUrl.split(',')[1];
      const filename = `step-${index + 1}.png`;
      screenshotsFolder.file(filename, base64Data, { base64: true });
      mdContent += `![${step.title}](./screenshots/${filename})\n\n`;
    }
  });

  zip.file(`${workflow.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.md`, mdContent);

  return await zip.generateAsync({ type: 'blob' });
}
