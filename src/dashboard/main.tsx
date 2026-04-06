import { render } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { WorkflowStorage } from '../lib/storage-provider';
import { importPdfAsWorkflow } from '../lib/pdf-importer';
import { mergeWorkflows } from '../lib/merger';
import { TranslatorHub } from '../lib/translator-hub';
import { Workflow } from '../types/workflow';
import { FlipbookViewer } from './components/FlipbookViewer';
import { PdfHub } from './components/PdfHub';
import './dashboard.css';

function Dashboard() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'flipbook'>('grid');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentTab, setCurrentTab] = useState<'workflows' | 'flipbatch' | 'brand' | 'analytics' | 'pdfhub'>('workflows');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [apiKey, setApiKey] = useState<string>('');

  useEffect(() => {
    loadWorkflows();
    const saved = localStorage.getItem('dashboard-theme');
    if (saved === 'light') toggleTheme(false); // Default is dark now
    else toggleTheme(true);
    
    chrome.storage.local.get(['geminiApiKey'], (res) => {
      setApiKey(String(res.geminiApiKey || ''));
    });
  }, []);

  const toggleTheme = (force?: boolean) => {
    const next = typeof force === 'boolean' ? force : !isDarkMode;
    setIsDarkMode(next);
    document.body.setAttribute('data-theme', next ? 'dark' : 'light');
    localStorage.setItem('dashboard-theme', next ? 'dark' : 'light');
  };

  const loadWorkflows = async () => {
    const list = await WorkflowStorage.getAllWorkflows();
    list.sort((a, b) => b.updatedAt - a.updatedAt);
    setWorkflows(list);
  };

  const handleImportPdf = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    try {
      const wf = await importPdfAsWorkflow(file);
      await WorkflowStorage.saveWorkflow(wf);
      await loadWorkflows();
      if (currentTab === 'flipbatch') openFlipbook(wf.id);
    } catch (err) {
      alert('Import failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMerge = async () => {
    if (selectedIds.length < 2) return;
    const toMerge = workflows.filter(w => selectedIds.includes(w.id));
    const title = prompt('Consolidated Title:', 'Master Guide');
    if (!title) return;
    setIsProcessing(true);
    try {
      const merged = mergeWorkflows(toMerge, title);
      await WorkflowStorage.saveWorkflow(merged);
      await loadWorkflows();
      setSelectedIds([]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTranslate = async (wf: Workflow) => {
    const lang = prompt('Target Language Code (hi, fr, ja):', 'hi');
    if (!lang || !apiKey) return;
    setIsProcessing(true);
    try {
      const translated = await TranslatorHub.translateWorkflow(wf, lang);
      await WorkflowStorage.saveWorkflow(translated);
      await loadWorkflows();
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleDelete = async (id: string, e: any) => {
    e.stopPropagation();
    if (confirm('Delete this asset permanently?')) {
      await WorkflowStorage.deleteWorkflow(id);
      await loadWorkflows();
    }
  };

  const openFlipbook = (id: string) => {
    setSelectedWorkflowId(id);
    setViewMode('flipbook');
  };

  if (viewMode === 'flipbook' && selectedWorkflowId) {
    const wf = workflows.find(w => w.id === selectedWorkflowId);
    return wf ? <FlipbookViewer workflow={wf} onClose={() => setViewMode('grid')} /> : null;
  }

  return (
    <div className="dashboard-container glass">
      {isProcessing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.8)', zIndex: 3000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white', backdropFilter: 'blur(8px)' }}>
          <div className="recording-dot" style={{ width: '40px', height: '40px' }} />
          <h2 className="mono" style={{ marginTop: '24px', fontSize: '14px', letterSpacing: '0.2em' }}>PROCESSING_ASSET...</h2>
        </div>
      )}
      
      <aside className="sidebar">
        <div className="logo-area">
          <img src="/icon.png" width="28" style={{ border: '1px solid var(--border)', borderRadius: '4px' }} />
          <span>STUDIO</span>
        </div>
        
        <nav>
          <a onClick={() => setCurrentTab('workflows')} className={currentTab === 'workflows' ? 'active' : ''}>SOP LIBRARY</a>
          <a onClick={() => setCurrentTab('flipbatch')} className={currentTab === 'flipbatch' ? 'active' : ''}>FLIPBATCH PRO</a>
          <a onClick={() => setCurrentTab('pdfhub')} className={currentTab === 'pdfhub' ? 'active' : ''}>DOC PREPROCESSOR</a>
          <a onClick={() => setCurrentTab('brand')} className={currentTab === 'brand' ? 'active' : ''}>BRAND CENTRAL</a>
          <a onClick={() => setCurrentTab('analytics')} className={currentTab === 'analytics' ? 'active' : ''}>ANALYTICS</a>
          
          <div style={{ padding: '32px 32px 8px 32px', fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>CAPABILITIES</div>
          <a href="#" className="disabled-tool">CAPTURE ENGINE</a>
          <a href="#" className="disabled-tool">LOGIC OVERLAY</a>
          <a href="#" onClick={(e) => { e.preventDefault(); if (selectedIds.length > 1) handleMerge(); }} className={selectedIds.length > 1 ? 'ready' : 'disabled-tool'}>
            MERGE CORE {selectedIds.length > 1 ? `(${selectedIds.length})` : ''}
          </a>
        </nav>
        
        <div className="sidebar-footer">
          <div className="mono" style={{ fontSize: '9px', color: 'var(--text-muted)', marginBottom: '4px' }}>HEALTH: STABLE</div>
          <div className="mono" style={{ fontSize: '9px', color: 'var(--text-muted)' }}>LVL: PLATINUM_EDITION</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="dashboard-header cascade-item stagger-1">
          <div style={{ flex: 1 }}>
            <h2 className="title-accent">
              {currentTab === 'workflows' ? 'Repository' : 
               currentTab === 'flipbatch' ? 'FlipBatch' :
               currentTab === 'pdfhub' ? 'Preprocessor' : 'Studio Configuration'}
            </h2>
            <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              {workflows.length} OBJECTS DETECTED • SYSTEM_READY
            </div>
          </div>
          
          <div className="header-actions">
            <button className="theme-toggle" onClick={() => toggleTheme()} title="Switch Atmosphere">
              {isDarkMode ? '☼' : '☾'}
            </button>
            <input type="text" placeholder="Filter objects..." className="mono" style={{ fontSize: '12px' }} />
            <label className="btn btn-secondary" style={{ cursor: 'pointer', fontSize: '11px' }}>
              IMPORT PDF
              <input type="file" accept=".pdf" onChange={handleImportPdf} style={{ display: 'none' }} />
            </label>
            <button className="btn" style={{ fontSize: '11px' }}>NEW SESSION</button>
          </div>
        </header>

        {currentTab === 'workflows' && (
          <div className="workflow-grid">
            {workflows.map((wf, idx) => (
              <div key={wf.id} className={`workflow-card cascade-item stagger-${Math.min(idx + 2, 5)} ${selectedIds.includes(wf.id) ? 'selected' : ''}`} onClick={() => toggleSelection(wf.id)}>
                <div className="card-preview">
                  {wf.steps[0]?.screenshotDataUrl ? (
                    <img src={wf.steps[0].screenshotDataUrl} />
                  ) : (
                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.02)', color: 'var(--text-muted)', fontSize: '12px' }}>NO_PREVIEW_IMG</div>
                  )}
                  <div className="card-overlay" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openFlipbook(wf.id)}>PLAY STUDIO</button>
                  </div>
                </div>
                <div className="card-info">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <h4 style={{ margin: 0, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{wf.title}</h4>
                    <input type="checkbox" checked={selectedIds.includes(wf.id)} readOnly style={{ width: '14px', height: '14px' }} />
                  </div>
                  <div className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    {wf.steps.length} STPS • {new Date(wf.updatedAt).toLocaleDateString()}
                  </div>
                  <div className="card-actions" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => handleTranslate(wf)}>LOCALIZE</button>
                    <button className="delete" onClick={(e: any) => handleDelete(wf.id, e)}>PURGE</button>
                  </div>
                </div>
              </div>
            ))}
            
            {workflows.length === 0 && (
              <div className="empty-state cascade-item stagger-2">
                <p>REPOSITORY EMPTY</p>
                <button className="btn btn-secondary">INIT FIRST CAPTURE</button>
              </div>
            )}
          </div>
        )}

        {currentTab === 'flipbatch' && (
          <div className="card flipbatch-standalone cascade-item stagger-2" style={{ textAlign: 'center', padding: '80px 40px', border: '1px dashed var(--border)', background: 'transparent' }}>
             <h2 className="title-accent" style={{ fontSize: '28px', marginBottom: '16px' }}>DROP_PDF_TO_FLIP</h2>
             <p style={{ color: 'var(--text-muted)', marginBottom: '40px', maxWidth: '500px', margin: '0 auto 40px auto' }}>Convert existing enterprise documentation into high-fidelity 3D interactive assets using FlipBatch Studio.</p>
             <label className="btn" style={{ padding: '16px 48px', fontSize: '14px', cursor: 'pointer' }}>
               OPEN ASSET
               <input type="file" accept=".pdf" onChange={handleImportPdf} style={{ display: 'none' }} />
             </label>
          </div>
        )}

        {currentTab === 'pdfhub' && <div className="cascade-item stagger-2"><PdfHub /></div>}

        {currentTab === 'brand' && (
          <div className="card brand-central cascade-item stagger-2">
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <h2 className="title-accent" style={{ margin: 0 }}>Identity Core</h2>
                <div className="mono" style={{ padding: '4px 12px', background: 'rgba(139,92,246,0.1)', color: 'var(--primary)', borderRadius: '4px', fontSize: '9px', fontWeight: 'bold' }}>PLATINUM_VERIFIED</div>
             </div>
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '48px' }}>
                <div>
                   <div style={{ marginBottom: '24px' }}>
                      <label className="mono" style={{ display: 'block', fontSize: '10px', marginBottom: '8px', color: 'var(--text-muted)' }}>PRIMARY_BRAND_AXIS</label>
                      <input type="color" defaultValue="#8b5cf6" style={{ width: '100%', height: '48px', background: 'transparent' }} />
                   </div>
                   <div className="card" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)' }}>
                      <strong className="mono" style={{ fontSize: '11px', display: 'block', marginBottom: '12px' }}>COMPLIANCE_SIGNATURE</strong>
                      <div className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                         DOC_ID: <code style={{ color: 'var(--text-main)' }}>PCS-{Math.random().toString(36).substr(2, 9).toUpperCase()}</code>
                      </div>
                      <input type="text" placeholder="AUTHORITY_NAME" className="mono" style={{ padding: '8px', fontSize: '11px' }} />
                   </div>
                </div>
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '48px' }}>
                   <label className="mono" style={{ display: 'block', fontSize: '10px', marginBottom: '8px', color: 'var(--text-muted)' }}>GLOBAL_IDENTITY_MARK</label>
                   <div style={{ width: '100%', height: '120px', border: '1px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '11px', marginBottom: '24px' }}>
                      UPLOAD_BRAND_SVG
                   </div>
                   <label className="mono" style={{ display: 'block', fontSize: '10px', marginBottom: '8px', color: 'var(--text-muted)' }}>CERTIFIED_SIGN_OFF</label>
                   <div style={{ background: 'white', borderRadius: '4px', padding: '12px' }}>
                      <canvas id="signature-pad" width="300" height="100" style={{ background: 'white', cursor: 'crosshair', width: '100%', height: '80px' }}></canvas>
                   </div>
                </div>
             </div>
             <button className="btn" style={{ marginTop: '48px', width: '100%' }}>PERSIST IDENTITY CONFIG</button>
          </div>
        )}

        {currentTab === 'analytics' && (
          <div className="analytics-hub cascade-item stagger-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
             <div className="card" style={{ padding: '32px' }}>
                <span className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>TOTAL_CAPTURES</span>
                <div style={{ fontSize: '40px', fontWeight: '700', marginTop: '12px' }}>{workflows.length}</div>
                <div className="mono" style={{ fontSize: '9px', color: '#10b981', marginTop: '12px' }}>STATUS: OPTIMAL</div>
             </div>
             <div className="card" style={{ padding: '32px' }}>
                <span className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>USER_ENGAGEMENT</span>
                <div style={{ fontSize: '40px', fontWeight: '700', marginTop: '12px' }}>1.2K</div>
                <div className="mono" style={{ fontSize: '9px', color: 'var(--primary)', marginTop: '12px' }}>AVG_SESSION: 4M_12S</div>
             </div>
             <div className="card" style={{ padding: '32px' }}>
                <span className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>COMPUTATIONAL_SAVINGS</span>
                <div style={{ fontSize: '40px', fontWeight: '700', marginTop: '12px' }}>$4.2K</div>
                <div className="mono" style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '12px' }}>ESTIMATED_STUDIO_ROI</div>
             </div>
          </div>
        )}
      </main>
      <style>{`
        .workflow-card.selected { border: 2px solid var(--primary); box-shadow: 0 0 20px rgba(139,92,246,0.2); }
      `}</style>
    </div>
  );
}

render(<Dashboard />, document.getElementById('app')!);
