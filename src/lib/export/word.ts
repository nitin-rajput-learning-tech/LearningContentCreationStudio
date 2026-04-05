import { Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun } from 'docx';
import { Workflow, BrandConfig } from '../../types/workflow';

// Helper to convert base64 data URI to ArrayBuffer for docx
function base64DataUriToArrayBuffer(dataURI: string): ArrayBuffer {
  const base64 = dataURI.split(',')[1];
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function generateWordExport(workflow: Workflow, brand: BrandConfig): Promise<Blob> {
  const children: any[] = [];

  // Cover Page Title
  children.push(
    new Paragraph({
      text: workflow.title || 'Untitled',
      heading: HeadingLevel.TITLE,
      spacing: { after: 400 }
    }),
    new Paragraph({
      children: [
        new TextRun({ text: brand.workspaceName || 'My Workspace', size: 28, color: brand.primaryColor?.replace('#', '') || '0066A7' })
      ],
      spacing: { after: 200 }
    })
  );

  if (workflow.description) {
    children.push(new Paragraph({ text: workflow.description, spacing: { after: 800 } }));
  }

  // Steps
  workflow.steps.forEach((step, index) => {
    children.push(
      new Paragraph({
        text: `Step ${index + 1}: ${step.title}`,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 }
      })
    );

    if (step.description) {
      children.push(new Paragraph({ text: step.description, spacing: { after: 200 } }));
    }

    if (step.screenshotDataUrl) {
      try {
        const imageBuffer = base64DataUriToArrayBuffer(step.screenshotDataUrl);
        children.push(
          new Paragraph({
            children: [
              new ImageRun({
                data: imageBuffer,
                transformation: {
                  width: 600,
                  height: 337 // Assuming 16:9 ratio roughly
                },
                type: "png"
              })
            ],
            spacing: { after: 400 }
          })
        );
      } catch (e) {
        console.error('Failed to add image to word doc', e);
      }
    }
  });

  const doc = new Document({
    sections: [{
      properties: {},
      children: children
    }],
    creator: "Learning Content Creation Studio",
    title: workflow.title,
    description: "Exported Process",
  });

  return await Packer.toBlob(doc);
}
