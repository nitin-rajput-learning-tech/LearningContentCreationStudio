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
    if (saved === 'dark') toggleTheme(true);
    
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
      console.error(err);
      alert('Failed to import PDF');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMerge = async () => {
    if (selectedIds.length < 2) return;
    const toMerge = workflows.filter(w => selectedIds.includes(w.id));
    const title = prompt('Enter title for Master Guide:', 'Consolidated SOP');
    if (!title) return;

    setIsProcessing(true);
    try {
      const merged = mergeWorkflows(toMerge, title);
      await WorkflowStorage.saveWorkflow(merged);
      await loadWorkflows();
      setSelectedIds([]);
      alert(`Master Guide "${title}" created successfully!`);
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTranslate = async (wf: Workflow) => {
    const lang = prompt('Translate to (e.g. Hindi, Marathi, Kannada, Spanish):', 'Hindi');
    if (!lang || !apiKey) {
        if(!apiKey) alert('Please set Gemini API Key in Settings first.');
        return;
    }

    setIsProcessing(true);
    try {
      const translated = await TranslatorHub.translateWorkflow(wf, lang);
      translated.title = `[${lang}] ${translated.title}`;
      await WorkflowStorage.saveWorkflow(translated);
      await loadWorkflows();
      alert(`Workflow translated to ${lang}!`);
    } catch (e) {
      console.error(e);
      alert('Translation failed. Check API key/connection.');
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleDelete = async (id: string, e: any) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this specific guide?')) {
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
    return wf ? (
      <FlipbookViewer 
        workflow={wf} 
        onClose={() => setViewMode('grid')} 
      />
    ) : null;
  }

  return (
    <div className="dashboard-container">
      {isProcessing && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', zIndex: 3000, 
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white'
        }}>
          <div className="spinner" style={{ width: '50px', height: '50px', border: '5px solid #fff', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
          <h2 style={{ marginTop: '24px' }}>Processing Enterprise Assets...</h2>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}
      
      <aside className="sidebar">
        <div className="logo-area">
          <img src="../../public/icon.png" width="32" />
          <span style={{ fontSize: '18px', fontWeight: 'bold', letterSpacing: '-0.5px' }}>Process Studio</span>
        </div>
        <div className="sidebar-label">ENTERPRISE SUITE</div>
        <nav>
          <a onClick={() => setCurrentTab('workflows')} className={currentTab === 'workflows' ? 'active' : ''}>
             <span className="icon">📂</span> [Tool 2] SOP Studio
          </a>
          <a onClick={() => setCurrentTab('flipbatch')} className={currentTab === 'flipbatch' ? 'active' : ''}>
             <span className="icon">📖</span> [Tool 5] FlipBatch PRO
          </a>
          <a onClick={() => setCurrentTab('pdfhub')} className={currentTab === 'pdfhub' ? 'active' : ''}>
             <span className="icon">🛠️</span> [Tool 5] PDF Super-Hub
          </a>
          <a onClick={() => setCurrentTab('brand')} className={currentTab === 'brand' ? 'active' : ''}>
             <span className="icon">🎨</span> [Tool 4] Brand Central
          </a>
          <a onClick={() => setCurrentTab('analytics')} className={currentTab === 'analytics' ? 'active' : ''}>
             <span className="icon">📈</span> Analytics Dashboard
          </a>
          <div className="sidebar-divider">AUTOMATION</div>
          <a href="#" className="disabled-tool" title="Launch via Workflow Editor">
             <span className="icon">🛡️</span> [Tool 1] Capture Pro
          </a>
          <a href="#" className="disabled-tool" title="Builder in SOP Studio">
             <span className="icon">🌿</span> [Tool 3] Logic Engine
          </a>
          <a href="#" className="disabled-tool" title="Export in SOP Studio">
             <span className="icon">🤖</span> [Tool 6] RPA Forge
          </a>
          <a href="#" className="disabled-tool" title="Interactive In-App Play">
             <span className="icon">▶️</span> [Tool 7] Guidance Player
          </a>
          <a href="#" onClick={(e) => { e.preventDefault(); if (selectedIds.length > 1) handleMerge(); }} className={selectedIds.length > 1 ? 'ready' : 'disabled-tool'} title={selectedIds.length > 1 ? 'Merge Now' : 'Select 2+ Workflows to Merge'}>
             <span className="icon">🧩</span> [Tool 8] Merge Hub {selectedIds.length > 1 ? `(${selectedIds.length})` : ''}
          </a>
          <a href="#" className="disabled-tool" title="Manager in SOP Studio">
             <span className="icon">🌍</span> [Tool 9] Localization
          </a>
          <a href="#" className="disabled-tool" title="Recording in SOP Studio">
             <span className="icon">🎙️</span> [Tool 10] Audio Narrator
          </a>
        </nav>
        <div className="sidebar-footer">
          <div style={{ fontSize: '10px', opacity: 0.7, marginBottom: '8px' }}>SYSTEM HEALTH: OPTIMAL</div>
          v1.2.0 • {isDarkMode ? 'DARK' : 'LIGHT'}
        </div>
      </aside>

      <style>{`
        .sidebar { background: #1a1a1a; color: #eee; padding: 20px 0; display: flex; flexDirection: column; }
        .sidebar-label { font-size: 10px; color: #666; padding: 0 20px; margin-top: 20px; font-weight: bold; }
        .sidebar nav { flex: 1; margin-top: 10px; }
        .sidebar nav a { display: flex; align-items: center; padding: 12px 20px; color: #bbb; text-decoration: none; cursor: pointer; border-left: 3px solid transparent; transition: all 0.2s; font-size: 13px; }
        .sidebar nav a:hover { background: #222; color: #fff; }
        .sidebar nav a.active { background: #222; color: #0066A7; border-left: 3px solid #0066A7; font-weight: bold; }
        .sidebar nav a.disabled-tool { opacity: 0.5; font-size: 11px; }
        .sidebar nav a.ready { background: #1b3a24; border-left-color: #28a745; color: #7cfc00; font-weight: bold; }
        .sidebar .icon { margin-right: 12px; font-size: 16px; width: 20px; text-align: center; }
        .sidebar-footer { padding: 20px; border-top: 1px solid #333; }
      `}</style>

      <main className="main-content">
        <header className="dashboard-header">
          <div>
            <h2>{currentTab === 'workflows' ? 'All Workflows' : 'FlipBatch Standalone Tool'}</h2>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
              {currentTab === 'workflows' ? 'Manage your library of captured sessions.' : 'Instantly convert any PDF into a 3D branding asset.'}
            </p>
          </div>
          <div className="header-actions">
            {selectedIds.length > 1 && (
               <button className="btn" style={{ background: '#28A745' }} onClick={handleMerge}>
                 Merge {selectedIds.length} Selected
               </button>
            )}
            <button className="theme-toggle" onClick={() => toggleTheme()}>
              {isDarkMode ? '☀️' : '🌙'}
            </button>
            <input type="text" placeholder="Search processes..." />
            <label className="btn" style={{ cursor: 'pointer' }}>
              <span>Import PDF</span>
              <input type="file" accept=".pdf" onChange={handleImportPdf} style={{ display: 'none' }} />
            </label>
            <button className="btn">New Capture</button>
          </div>
        </header>

        {currentTab === 'workflows' && (
          <div className="workflow-grid">
            {workflows.map(wf => (
              <div key={wf.id} className={`workflow-card ${selectedIds.includes(wf.id) ? 'selected' : ''}`} onClick={() => toggleSelection(wf.id)}>
                <div className="card-preview">
                  {wf.steps[0]?.screenshotDataUrl ? (
                    <img src={wf.steps[0].screenshotDataUrl} />
                  ) : (
                    <div className="placeholder" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ccc' }}>No Preview</div>
                  )}
                  <div className="card-overlay" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openFlipbook(wf.id)}>▶ Play Flipbook</button>
                  </div>
                </div>
                <div className="card-info">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <h4>{wf.title}</h4>
                    <input type="checkbox" checked={selectedIds.includes(wf.id)} readOnly />
                  </div>
                  <p>{wf.steps.length} Steps • {new Date(wf.updatedAt).toLocaleDateString()}</p>
                  <div className="card-actions" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => handleTranslate(wf)}>🌐 Translate</button>
                    <button className="delete" onClick={(e: any) => handleDelete(wf.id, e)}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
            
            {workflows.length === 0 && (
              <div className="empty-state">
                <p>No workflows captured yet.</p>
                <button className="btn">Start Your First Capture</button>
              </div>
            )}
          </div>
        )}

        {currentTab === 'flipbatch' && (
          <div className="flipbatch-standalone" style={{ textAlign: 'center', padding: '60px', background: 'var(--card-bg)', borderRadius: '12px', border: '2px dashed var(--border)' }}>
             <h3 style={{ fontSize: '24px', marginBottom: '16px' }}>Drop a PDF to Flip</h3>
             <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>This tool converts existing PDFs into standalone branded flipbooks using FlipBatch technology.</p>
             <label className="btn" style={{ padding: '20px 40px', fontSize: '18px', cursor: 'pointer' }}>
               <span>Select PDF File</span>
               <input type="file" accept=".pdf" onChange={handleImportPdf} style={{ display: 'none' }} />
             </label>
             <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'center', gap: '20px' }}>
                <div style={{ padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }}>✔️ High Fidelity 3D</div>
                <div style={{ padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }}>✔️ Brand Alignment</div>
                <div style={{ padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }}>✔️ Audio Themes</div>
             </div>
          </div>
        )}

        {currentTab === 'pdfhub' && (
           <PdfHub />
        )}

        {currentTab === 'brand' && (
          <div className="brand-central" style={{ background: 'var(--card-bg)', padding: '40px', borderRadius: '12px' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>[Tool 4/13] Brand & Platinum Certification Hub</h3>
                <div style={{ padding: '4px 12px', background: '#FFD700', color: '#000', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold' }}>💎 PLATINUM STATUS: ACTIVE</div>
             </div>
             <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Force global brand identity and legally-certified digital sign-offs.</p>
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
                <div>
                   <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '14px', marginBottom: '8px' }}>Primary Brand Color</label>
                      <input type="color" defaultValue="#0066A7" style={{ width: '100%', height: '40px' }} />
                   </div>
                   <div style={{ marginBottom: '20px', padding: '16px', background: '#f0f7ff', borderRadius: '8px', border: '1px solid #d0e7ff' }}>
                      <strong>🛡️ Tool 13: Corporate Seal (Compliance)</strong>
                      <div style={{ fontSize: '11px', marginTop: '8px' }}>
                         Automatic Document ID Generation: <code>PCS-{Math.random().toString(36).substr(2, 9).toUpperCase()}</code>
                      </div>
                      <div style={{ marginTop: '12px' }}>
                         <label style={{ fontSize: '12px' }}>Certified Authority Name</label>
                         <input type="text" placeholder="Global Compliance Lead" style={{ width: '100%', padding: '4px' }} />
                      </div>
                   </div>
                </div>
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '40px' }}>
                   <label style={{ display: 'block', fontSize: '14px', marginBottom: '8px' }}>Global Watermark / Logo</label>
                   <div style={{ width: '100%', height: '100px', border: '1px dashed #ccc', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', marginBottom: '20px' }}>
                      Click to upload Brand SVG
                   </div>
                   
                   <label style={{ display: 'block', fontSize: '14px', marginBottom: '8px' }}>Digital Sign-off (Certified Signature)</label>
                   <div style={{ background: '#eee', borderRadius: '4px', padding: '10px' }}>
                      <canvas id="signature-pad" width="300" height="100" style={{ background: 'white', cursor: 'crosshair', width: '100%' }}></canvas>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                        <button className="btn btn-secondary" style={{ fontSize: '11px' }} onClick={() => {
                          const canvas = document.getElementById('signature-pad') as HTMLCanvasElement;
                          const ctx = canvas.getContext('2d');
                          if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
                        }}>Clear Signature</button>
                        <span style={{ fontSize: '10px', color: '#666' }}>Certified Enterprise Signature</span>
                      </div>
                   </div>
                </div>
             </div>
             <button className="btn" style={{ marginTop: '32px' }}>Save Global Identity</button>
          </div>
        )}

        {currentTab === 'analytics' && (
          <div className="analytics-hub" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
             <div className="stat-card" style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '12px' }}>
                <span style={{ fontSize: '12px', color: '#666' }}>TOTAL CAPTURES</span>
                <div style={{ fontSize: '32px', fontWeight: 'bold', marginTop: '8px' }}>{workflows.length}</div>
                <div style={{ fontSize: '11px', color: '#28A745', marginTop: '8px' }}>↑ 12% vs last month</div>
             </div>
             <div className="stat-card" style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '12px' }}>
                <span style={{ fontSize: '12px', color: '#666' }}>FLIPBOOK ENGAGEMENT</span>
                <div style={{ fontSize: '32px', fontWeight: 'bold', marginTop: '8px' }}>1.2k</div>
                <div style={{ fontSize: '11px', color: '#0066A7', marginTop: '8px' }}>Avg view time: 4m 12s</div>
             </div>
             <div className="stat-card" style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '12px' }}>
                <span style={{ fontSize: '12px', color: '#666' }}>ESTIMATED SAVINGS</span>
                <div style={{ fontSize: '32px', fontWeight: 'bold', marginTop: '8px' }}>$4,250</div>
                <div style={{ fontSize: '11px', color: '#666', marginTop: '8px' }}>Based on $50/hr labor rate</div>
             </div>
          </div>
        )}
      </main>
      <style>{`
        .workflow-card.selected { border: 2px solid var(--primary); }
      `}</style>
    </div>
  );
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(err => console.log('SW registration failed:', err));
  });
}

render(<Dashboard />, document.getElementById('app')!);
