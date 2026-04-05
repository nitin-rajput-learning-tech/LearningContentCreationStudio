import { useState, useEffect } from 'preact/hooks';
import { runExport } from '../../lib/export';
import { Workflow, BrandConfig } from '../../types/workflow';
import { StorageProvider } from '../../lib/storage-provider';
import { UniversalSync } from '../../lib/integrations/universal-sync';
import { WorkerController } from '../../lib/worker-controller';

interface ExportPanelProps {
  workflow: Workflow;
  onClose: () => void;
}

export function ExportPanel({ workflow, onClose }: ExportPanelProps) {
  const [format, setFormat] = useState<'html' | 'md' | 'pdf' | 'scorm' | 'docx' | 'pptx' | 'playwright' | 'quizlet'>('html');
  const [isExporting, setIsExporting] = useState(false);
  const [brand, setBrand] = useState<BrandConfig | null>(null);

  const [pdfSize, setPdfSize] = useState('a4');
  const [pdfOrientation, setPdfOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [layout, setLayout] = useState<'standard' | 'split' | 'compact' | 'eco'>('standard');
  const [showToC, setShowToC] = useState(true);
  const [includeQuiz, setIncludeQuiz] = useState(true);

  useEffect(() => {
    StorageProvider.get(['brandConfig', 'pdfSettings', 'includeQuiz']).then((result: any) => {
      const b = result.brandConfig || {
        workspaceName: '', primaryColor: '#0066A7', accentColor: '#F05A28', 
        fontFamily: 'Inter', footerText: '', backgroundColor: '#fff', logoDataUrl: '',
        layout: 'standard'
      };
      setBrand(b);
      setLayout(b.layout || 'standard');
      setIncludeQuiz(result.includeQuiz !== undefined ? Boolean(result.includeQuiz) : true);
      
      if (result.pdfSettings) {
        setPdfSize(result.pdfSettings.format || 'a4');
        setPdfOrientation(result.pdfSettings.orientation || 'portrait');
      }
    });
  }, []);

  const download = async (blob: Blob, name: string) => {
    // Phase 22 "Zero-Click" Strategy:
    // Bypass showSaveFilePicker to immediately download the file directly to the OS Downloads folder.
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    if (!brand) return;
    setIsExporting(true);
    try {
      let blob: Blob;
      const fileName = `${workflow.title.replace(/\s+/g, '_')}`;

      if (format === 'docx') {
        blob = await WorkerController.generateDocx(workflow);
        await download(blob, `${fileName}.docx`);
      } else if (format === 'pptx') {
        blob = await WorkerController.generatePptx(workflow);
        await download(blob, `${fileName}.pptx`);
      } else if (format === 'pdf') {
        const options = { paperSize: pdfSize, orientation: pdfOrientation, layout, showToC, includeQuiz };
        blob = await WorkerController.generatePdf(workflow, brand, options);
        await download(blob, `${fileName}.pdf`);
      } else {
        // Fallback for types not yet move to worker (HTML, Markdown)
        const options = { paperSize: pdfSize, orientation: pdfOrientation, layout, showToC, includeQuiz };
        await runExport(workflow, brand, format as any, options);
      }
    } catch (err) {
      console.error(err);
      alert('Hacker Export failed. Check console for worker diagnostics.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleUniversalSync = async (platform: 'google' | 'microsoft' | 'gamma') => {
    if (!brand) return;
    setIsExporting(true);
    if (platform === 'google') await UniversalSync.syncToGoogle(workflow, brand);
    else if (platform === 'microsoft') await UniversalSync.syncToMicrosoft(workflow, brand);
    else if (platform === 'gamma') await UniversalSync.syncToGamma(workflow);
    setIsExporting(false);
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{ background: 'white', padding: '24px', borderRadius: '12px', width: '90%', maxWidth: '400px', boxShadow: '0 10px 40px rgba(0,0,0,0.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
           <h3 style={{ margin: 0, color: '#1a1a1a' }}>Premium Publish Hub</h3>
           <button style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#999' }} onClick={onClose}>&times;</button>
        </div>

        <div style={{ marginBottom: '20px', padding: '12px', background: '#f5f5f5', borderRadius: '8px', border: '1px solid #ddd' }}>
           <h4 style={{ margin: '0 0 4px 0', color: '#333', fontSize: '13px' }}>🚀 Universal Platinum Sync</h4>
           <p style={{ margin: '0 0 12px 0', fontSize: '11px', color: '#666' }}>High-fidelity sync to your favorite workspace tools.</p>
           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <button 
                className="btn btn-primary" 
                style={{ background: '#0066A7', fontSize: '10px', padding: '8px 4px' }}
                onClick={() => handleUniversalSync('google')}
                disabled={isExporting}
              >
                Google Docs
              </button>
              <button 
                className="btn btn-primary" 
                style={{ background: '#D83B01', fontSize: '10px', padding: '8px 4px' }}
                onClick={() => handleUniversalSync('microsoft')}
                disabled={isExporting}
              >
                MS Word
              </button>
              <button 
                className="btn btn-primary" 
                style={{ background: '#7C3AED', fontSize: '10px', padding: '8px 4px' }}
                onClick={() => handleUniversalSync('gamma')}
                disabled={isExporting}
              >
                Sync Gamma
              </button>
           </div>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: 'bold' }}>Export Format</label>
          <select value={format} onChange={(e: any) => setFormat(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #ddd' }}>
            <option value="html">Interactive Web Portal (.html)</option>
            <option value="pdf">Standard PDF (.pdf)</option>
            <option value="docx">Microsoft Word (.docx)</option>
            <option value="pptx">PowerPoint (.pptx)</option>
            <option value="scorm">LMS SCORM Module</option>
            <option value="quizlet">Quizlet Flashcards</option>
          </select>
        </div>

        <div style={{ marginBottom: '20px' }}>
           <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '12px' }}>
              <input type="checkbox" checked={showToC} onChange={(e: any) => setShowToC(e.target.checked)} />
              Include Table of Contents
           </label>
           <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
              <input type="checkbox" checked={includeQuiz} onChange={(e: any) => setIncludeQuiz(e.target.checked)} />
              Include Knowledge Checks
           </label>
        </div>

        <button 
          className="btn btn-primary" 
          onClick={handleExport} 
          disabled={isExporting} 
          style={{ width: '100%', padding: '12px', fontWeight: 'bold' }}
        >
          {isExporting ? 'Generating...' : 'Download Assets'}
        </button>
      </div>
    </div>
  );
}
