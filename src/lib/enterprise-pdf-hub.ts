import { PDFDocument, degrees } from 'pdf-lib';
import jsPDF from 'jspdf';
import { Workflow, BrandConfig } from '../types/workflow';

/**
 * Enterprise PDF Hub (Consolidated)
 * 
 * Single unified hub for ALL PDF operations:
 * - Generation (SOP Export with branding, ToC, Quiz)
 * - Manipulation (Merge, Split, Rotate, Compress, Extract)
 *
 * Previously split across lib/pdf-service.ts and lib/export/pdf.ts.
 */

// ═══════════════════════════════════════════════════
// SECTION 1: SOP PDF GENERATION (jsPDF)
// ═══════════════════════════════════════════════════

export async function generatePdfExport(workflow: Workflow, brand: BrandConfig, options: any = {}): Promise<Blob> {
  const paperFormat = options.paperSize === 'custom' 
    ? [options.customWidth || 210, options.customHeight || 297]
    : options.paperSize;

  const doc = new jsPDF({
    orientation: options.orientation || 'portrait',
    unit: 'mm',
    format: paperFormat || 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2);

  const primary = brand.primaryColor || '#0066A7';
  const heading = brand.headingColor || primary;
  const secondary = brand.secondaryColor || '#555555';

  const addFooter = (currentPage: number, totalPages: number) => {
    doc.setFontSize(8);
    doc.setTextColor('#999999');
    doc.text(brand.footerText || '', margin, pageHeight - 10);
    if (options.showPageNumbers !== false) {
      doc.text(`Page ${currentPage} of ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
    }
  };

  // 1. Cover Page
  let yPos = 80;
  const logoAlign = brand.logoAlignment || 'center';
  const logoSize = brand.logoSize === 'small' ? 30 : brand.logoSize === 'large' ? 80 : 50;
  
  if (brand.logoDataUrl) {
    try {
      const x = logoAlign === 'left' ? margin : logoAlign === 'right' ? pageWidth - margin - logoSize : (pageWidth / 2) - (logoSize / 2);
      doc.addImage(brand.logoDataUrl, 'PNG', x, 40, logoSize, logoSize * 0.5);
      yPos = 100;
    } catch (e) { console.error(e); }
  }

  doc.setFontSize(28);
  doc.setTextColor(heading);
  const titleLines = doc.splitTextToSize(workflow.title || 'Untitled Workflow', contentWidth);
  doc.text(titleLines, logoAlign === 'left' ? margin : logoAlign === 'right' ? pageWidth - margin : pageWidth / 2, yPos, { align: logoAlign });
  
  doc.setFontSize(14);
  doc.setTextColor('#333333');
  doc.text(brand.workspaceName || '', logoAlign === 'left' ? margin : logoAlign === 'right' ? pageWidth - margin : pageWidth / 2, yPos + 25, { align: logoAlign });
  
  doc.setFontSize(10);
  doc.setTextColor('#888888');
  const dateStr = `Generated on ${new Date().toLocaleDateString()} ${options.includeTimestamp ? new Date().toLocaleTimeString() : ''}`;
  doc.text(dateStr, logoAlign === 'left' ? margin : logoAlign === 'right' ? pageWidth - margin : pageWidth / 2, yPos + 45, { align: logoAlign });

  // 2. Table of Contents
  if (options.showToC !== false) {
    doc.addPage();
    doc.setFontSize(18);
    doc.setTextColor(heading);
    doc.text('Table of Contents', margin, 30);
    doc.setDrawColor(primary);
    doc.line(margin, 35, margin + 40, 35);

    doc.setFontSize(11);
    doc.setTextColor(secondary);
    workflow.steps.forEach((step, idx) => {
      const ty = 50 + (idx * 8);
      if (ty > pageHeight - 30) return;
      doc.text(`${idx + 1}.`, margin, ty);
      doc.text(step.title || 'Action', margin + 8, ty);
    });
  }

  // 3. Sequential Steps
  for (let i = 0; i < workflow.steps.length; i++) {
    doc.addPage();
    const step = workflow.steps[i];
    let stepY = margin + 10;
    const isEco = brand.layout === 'eco';

    // Badge
    doc.setFillColor(isEco ? '#333333' : primary);
    doc.circle(margin + 5, stepY - 5, 5, 'F');
    doc.setTextColor('#FFFFFF');
    doc.setFontSize(10);
    doc.text(`${i + 1}`, margin + 5, stepY - 3.5, { align: 'center' });

    // Header
    doc.setFontSize(18);
    doc.setTextColor(isEco ? '#000000' : heading);
    const headLines = doc.splitTextToSize(step.title || 'Untitled Step', contentWidth - 15);
    doc.text(headLines, margin + 15, stepY);
    stepY += (headLines.length * 8) + 5;

    // Description
    if (step.description) {
      doc.setFontSize(12);
      doc.setTextColor(isEco ? '#111111' : secondary);
      const descLines = doc.splitTextToSize(step.description, contentWidth);
      doc.text(descLines, margin, stepY);
      stepY += (descLines.length * 6) + 10;
    }

    // Image
    if (step.screenshotDataUrl) {
      try {
        const imgHeight = (contentWidth * 9) / 16;
        if (stepY + imgHeight > pageHeight - 30) {
          doc.addPage();
          stepY = margin;
        }
        doc.addImage(step.screenshotDataUrl, 'PNG', margin, stepY, contentWidth, imgHeight, undefined, isEco ? 'FAST' : 'SLOW');
        stepY += imgHeight + 10;
      } catch (e) { console.error(e); }
    }

    // Branching Logic
    if (step.branches && step.branches.length > 0) {
      doc.setFontSize(10);
      doc.setTextColor(primary);
      doc.text('Decision Paths:', margin, stepY);
      stepY += 5;
      step.branches.forEach(b => {
        doc.text(`> ${b.label} -> Go to Step ID: ${b.targetStepId.substring(0, 8)}...`, margin + 5, stepY);
        stepY += 5;
      });
    }
  }

  // 4. Knowledge Check (Tool 20) - Optional
  if (options.includeQuiz) {
    doc.addPage();
    doc.setFontSize(22);
    doc.setTextColor(heading);
    doc.text('🎓 Knowledge Check', margin, 30);
    doc.setFontSize(12);
    doc.setTextColor(secondary);
    doc.text('Self-assessment to verify process mastery.', margin, 40);
    
    let qY = 60;
    // Use step-level quizzes if available, otherwise generic
    const stepQuizzes = workflow.steps.filter(s => s.quiz?.question);
    const questions = stepQuizzes.length > 0 
      ? stepQuizzes.map(s => ({ q: s.quiz!.question, a: s.quiz!.options.join(' / ') }))
      : [
          { q: "What is the primary objective of this process?", a: "____________________________________" },
          { q: "Identify the critical success factor in Step 1.", a: "____________________________________" },
          { q: "Which tool is used for the final validation?", a: "____________________________________" }
        ];

    questions.forEach((item, idx) => {
        if (qY > pageHeight - 40) { doc.addPage(); qY = margin; }
        doc.setFontSize(11);
        doc.setTextColor('#333333');
        doc.text(`${idx + 1}. ${item.q}`, margin, qY);
        doc.setFontSize(10);
        doc.setTextColor('#AAAAAA');
        doc.text(item.a, margin, qY + 8);
        qY += 25;
    });
  }

  // Global Page Numbering (2nd Pass)
  const totalPages = doc.getNumberOfPages();
  for (let j = 1; j <= totalPages; j++) {
    doc.setPage(j);
    addFooter(j, totalPages);
  }

  return doc.output('blob');
}


// ═══════════════════════════════════════════════════
// SECTION 2: PDF MANIPULATION (pdf-lib)
// ═══════════════════════════════════════════════════

export const PdfManipulator = {
  async merge(pdfBuffers: ArrayBuffer[]): Promise<Uint8Array> {
    const mergedPdf = await PDFDocument.create();
    for (const buffer of pdfBuffers) {
      const pdf = await PDFDocument.load(buffer);
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }
    return await mergedPdf.save();
  },

  async split(pdfBuffer: ArrayBuffer, ranges: number[][]): Promise<Uint8Array[]> {
    const pdf = await PDFDocument.load(pdfBuffer);
    const results: Uint8Array[] = [];
    for (const range of ranges) {
      const newPdf = await PDFDocument.create();
      const copiedPages = await newPdf.copyPages(pdf, range);
      copiedPages.forEach((page) => newPdf.addPage(page));
      results.push(await newPdf.save());
    }
    return results;
  },

  async rotate(pdfBuffer: ArrayBuffer, _pageIndex: number, rotation: number): Promise<Uint8Array> {
    const pdf = await PDFDocument.load(pdfBuffer);
    const pages = pdf.getPages();
    for (const page of pages) {
      page.setRotation(degrees(rotation));
    }
    return await pdf.save();
  },

  async compress(pdfBuffer: ArrayBuffer): Promise<Uint8Array> {
    const pdf = await PDFDocument.load(pdfBuffer);
    return await pdf.save();
  },

  async extractAllPages(pdfBuffer: ArrayBuffer): Promise<Uint8Array[]> {
    const pdf = await PDFDocument.load(pdfBuffer);
    const pagesCount = pdf.getPageCount();
    const results: Uint8Array[] = [];
    for (let i = 0; i < pagesCount; i++) {
        const newPdf = await PDFDocument.create();
        const [copiedPage] = await newPdf.copyPages(pdf, [i]);
        newPdf.addPage(copiedPage);
        results.push(await newPdf.save());
    }
    return results;
  }
};
