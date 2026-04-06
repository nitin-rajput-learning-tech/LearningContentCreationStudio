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
  const [format, setFormat] = useState<'html' | 'md' | 'pdf' | 'scorm' | 'docx' | 'pptx' | 'playwright'>('pdf');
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
        workspaceName: '', primaryColor: '#8b5cf6', accentColor: '#a855f7', 
        fontFamily: 'Outfit', footerText: '', backgroundColor: '#020617', logoDataUrl: '',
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
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    if (!brand) return;
    setIsExporting(true);
    try {
      const fileName = `${workflow.title.replace(/\s+/g, '_')}`;
      let blob: Blob;
      const options = { paperSize: pdfSize, orientation: pdfOrientation, layout, showToC, includeQuiz };

      if (format === 'docx') { blob = await WorkerController.generateDocx(workflow); await download(blob, `${fileName}.docx`); }
      else if (format === 'pptx') { blob = await WorkerController.generatePptx(workflow); await download(blob, `${fileName}.pptx`); }
      else if (format === 'pdf') {
        blob = await WorkerController.generatePdf(workflow, brand, options);
        await download(blob, `${fileName}.pdf`);
      } else {
        await runExport(workflow, brand, format as any, options);
      }
    } catch {
      alert('Export failed.');
    } finally { setIsExporting(false); }
  };

  const handleUniversalSync = async (platform: 'google' | 'microsoft') => {
    if (!brand) return;
    setIsExporting(true);
    if (platform === 'google') await UniversalSync.syncToGoogle(workflow, brand);
    else if (platform === 'microsoft') await UniversalSync.syncToMicrosoft(workflow, brand);
    setIsExporting(false);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(2,6,23,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(12px)' }}>
      <div className="card glass cascade-item stagger-1" style={{ padding: '32px', width: '90%', maxWidth: '440px', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
           <h3 className="title-accent" style={{ margin: 0 }}>Publish Hub</h3>
           <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-muted)' }} onClick={onClose}>×</button>
        </div>

        <div style={{ marginBottom: '24px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
           <div className="mono" style={{ fontSize: '10px', color: 'var(--primary)', marginBottom: '8px', fontWeight: '700' }}>CLOUD_CLIPBOARD_SYNC</div>
           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button className="btn btn-secondary" style={{ fontSize: '9px', padding: '10px 0' }} onClick={() => handleUniversalSync('google')} disabled={isExporting}>COPY_TO_DOCS</button>
              <button className="btn btn-secondary" style={{ fontSize: '9px', padding: '10px 0' }} onClick={() => handleUniversalSync('microsoft')} disabled={isExporting}>COPY_TO_WORD</button>
           </div>
           <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center' }}>
              Sync formats for clipboard. Paste directly into your target application.
           </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label className="mono" style={{ display: 'block', marginBottom: '8px', fontSize: '10px', color: 'var(--text-muted)' }}>TARGET_FORMAT</label>
          <select value={format} onChange={(e: any) => setFormat(e.target.value)} style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.03)', color: 'var(--text-main)', border: '1px solid var(--border)', fontSize: '13px' }}>
            <option value="pdf">Professional PDF (.pdf)</option>
            <option value="docx">Microsoft Word (.docx)</option>
            <option value="pptx">PowerPoint (.pptx)</option>
            <option value="md">Markdown (.md)</option>
            <option value="playwright">Automation Script (.js)</option>
            <option value="html">Studio Flipbook (.html)</option>
            <option value="scorm">LMS SCORM Module</option>
          </select>
        </div>

        <div style={{ marginBottom: '32px', display: 'grid', gap: '12px' }}>
           <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', cursor: 'pointer' }}>
              <input type="checkbox" checked={showToC} onChange={(e: any) => setShowToC(e.target.checked)} />
              Include Table of Contents
           </label>
           <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeQuiz} onChange={(e: any) => setIncludeQuiz(e.target.checked)} />
              Include Knowledge Checks
           </label>
        </div>

        <button className="btn" onClick={handleExport} disabled={isExporting} style={{ width: '100%', padding: '16px', fontWeight: '700', fontSize: '12px', letterSpacing: '0.05em' }}>
          {isExporting ? 'GENERATING_ASSETS...' : 'DOWNLOAD PRODUCTION BUNDLE'}
        </button>
      </div>
    </div>
  );
}
