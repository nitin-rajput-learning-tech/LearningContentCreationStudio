import { Document, Packer, Paragraph, ImageRun, AlignmentType, HeadingLevel } from 'docx';
import pptxgen from 'pptxgenjs';
import { Workflow } from '../types/workflow';

/**
 * Enterprise Office Exporter
 * Transmutes SOPs into professional Word and PowerPoint assets.
 */

export const OfficeExporter = {
  /**
   * Export Workflow to Word (.docx)
   */
  async toWord(workflow: Workflow): Promise<Blob> {
    const children: any[] = [
      new Paragraph({
        text: workflow.title,
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: workflow.description || "Enterprise Standard Operating Procedure",
        alignment: AlignmentType.CENTER,
      }),
    ];

    for (const [index, step] of workflow.steps.entries()) {
      children.push(
        new Paragraph({
          text: `Step ${index + 1}: ${step.title}`,
          heading: HeadingLevel.HEADING_2,
        }),
        new Paragraph({
          text: step.description,
        })
      );

      if (step.screenshotDataUrl) {
        try {
          const response = await fetch(step.screenshotDataUrl);
          const buf = await response.arrayBuffer();
          
          children.push(
            new Paragraph({
              children: [
                new ImageRun({
                  data: buf,
                  transformation: { width: 600, height: 350 },
                } as any),
              ],
              alignment: AlignmentType.CENTER,
            })
          );
        } catch (e) {
          console.error("Image export error", e);
        }
      }
    }

    const doc = new Document({
      sections: [{
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children,
      }],
    });

    return await Packer.toBlob(doc);
  },

  /**
   * Export Workflow to PowerPoint (.pptx)
   */
  async toPowerPoint(workflow: Workflow): Promise<Blob> {
    const pres = new pptxgen();
    pres.layout = 'LAYOUT_16x9';

    // Title Slide
    const titleSlide = pres.addSlide();
    titleSlide.addText(workflow.title, { 
      x: 1, y: 1.5, w: 8, h: 1, 
      fontSize: 32, bold: true, align: 'center', color: '0066A7' 
    });

    // Step Slides
    workflow.steps.forEach((step, index) => {
      const slide = pres.addSlide();
      slide.addText(`Step ${index + 1}: ${step.title}`, { 
        x: 0.5, y: 0.3, w: 9, h: 0.5, 
        fontSize: 24, bold: true, color: '0066A7' 
      });
      
      slide.addText(step.description, { 
        x: 0.5, y: 0.8, w: 9, h: 1, 
        fontSize: 14 
      });

      if (step.screenshotDataUrl) {
        slide.addImage({ 
          data: step.screenshotDataUrl, 
          x: 1, y: 1.8, w: 8, h: 4.5 
        });
      }
    });

    // Cast write params to any to bypass outdated type definitions if necessary
    const buffer = await pres.write('arraybuffer' as any);
    return new Blob([buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  }
};
