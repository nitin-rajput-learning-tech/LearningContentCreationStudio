import { useState } from 'preact/hooks';
import { PdfManipulator as PdfService } from '../../lib/enterprise-pdf-hub';
import JSZip from 'jszip';
import './pdf-hub.css';

/**
 * Enterprise PDF Hub (Tool 5 Expansion)
 * A professional interface for manipulating SOPs and external PDFs.
 * Inspired by SmallPDF and Foxit.
 */

export function PdfHub() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [rotation, setRotation] = useState(0);

  const handleFileSelect = (e: any) => {
    setSelectedFile(e.target.files[0]);
  };

  const download = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleMerge = async (e: any) => {
    const files = Array.from(e.target.files) as File[];
    if (files.length < 2) return;
    setIsProcessing(true);
    try {
      const buffers = await Promise.all(files.map(f => f.arrayBuffer()));
      const merged = await PdfService.merge(buffers);
      download(new Blob([merged as any], { type: 'application/pdf' }), 'merged_document.pdf');
    } catch (err) {
      console.error(err);
      alert('Merge failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRotate = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    try {
      const buffer = await selectedFile.arrayBuffer();
      const nextRot = (rotation + 90) % 360;
      const rotated = await PdfService.rotate(buffer, 0, nextRot);
      setSelectedFile(new File([rotated as any], selectedFile.name, { type: 'application/pdf' }));
      setRotation(nextRot);
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompress = async () => {
     if (!selectedFile) return;
     setIsProcessing(true);
     try {
       const buffer = await selectedFile.arrayBuffer();
       const compressed = await PdfService.compress(buffer);
       download(new Blob([compressed as any], { type: 'application/pdf' }), `compressed_${selectedFile.name}`);
     } catch (e) {
       console.error(e);
     } finally {
       setIsProcessing(false);
     }
  };

  const handleSplit = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    try {
      const buffer = await selectedFile.arrayBuffer();
      const pages = await PdfService.extractAllPages(buffer);
      
      const zip = new JSZip();
      pages.forEach((page, i) => {
        zip.file(`page_${i + 1}.pdf`, page);
      });
      
      const content = await zip.generateAsync({ type: 'blob' });
      download(content, `split_pages_${selectedFile.name.replace('.pdf', '')}.zip`);
    } catch (e) {
      console.error(e);
      alert('Split failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="pdf-hub-container">
      <div className="pdf-hub-header">
        <h3>[Tool 5] FlipBatch / PDF Super-Hub</h3>
        <p>Enterprise-grade document manipulation. No servers, 100% private.</p>
      </div>

      <div className="pdf-hub-grid">
        <div className="pdf-tool-card" style={{ gridColumn: 'span 2' }}>
           <div className="tool-icon">🧩</div>
           <h4>Merge Hub</h4>
           <p>Combine multiple SOPs or PDFs into a single master asset.</p>
           <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
             <span>🚀 Select 2+ Files to Merge</span>
             <input type="file" multiple accept=".pdf" onChange={handleMerge} style={{ display: 'none' }} />
           </label>
        </div>

        <div className="pdf-tool-card">
           <div className="tool-icon">🔄</div>
           <h4>Rotate & Perfect</h4>
           <div style={{ margin: '16px 0', width: '100px', height: '140px', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.3s transform', transform: `rotate(${rotation}deg)` }}>
              <div style={{ fontSize: '10px', color: '#999' }}>SOP PREVIEW</div>
           </div>
           <p>Fix orientation for scannable assets.</p>
           <input type="file" accept=".pdf" onChange={handleFileSelect} />
           <button className="btn" disabled={!selectedFile} onClick={handleRotate}>Rotate 90° CW</button>
        </div>

        <div className="pdf-tool-card">
           <div className="tool-icon">📉</div>
           <h4>Compressor</h4>
           <p>High-performance resaving for email and mobile sharing.</p>
           <button className="btn" disabled={!selectedFile} onClick={handleCompress}>Optimize Now</button>
        </div>

        <div className="pdf-tool-card" style={{ gridColumn: 'span 2' }}>
           <div className="tool-icon">✂️</div>
           <h4>Split & Extract</h4>
           <p>Extract all pages as individual documents (Downloaded as ZIP).</p>
           <button className="btn" disabled={!selectedFile} onClick={handleSplit}>🚀 Split All Pages</button>
        </div>
      </div>

      {isProcessing && (
        <div className="pdf-hub-spinner">
           <div className="spinner"></div>
           <span>Performing Core Operations...</span>
        </div>
      )}
    </div>
  );
}
