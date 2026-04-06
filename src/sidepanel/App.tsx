import { useState, useEffect } from 'preact/hooks';
import { StorageProvider } from '../lib/storage-provider';
import { Home } from './pages/Home';
import { WorkflowEditor } from './pages/WorkflowEditor';
import { BrandEditor } from './pages/BrandEditor';
import { Settings } from './pages/Settings';

export type Page = 'home' | 'editor' | 'brand' | 'settings';

export function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    StorageProvider.get(['theme']).then((res) => {
      const savedTheme = res.theme || 'dark';
      setTheme(savedTheme);
      document.body.setAttribute('data-theme', savedTheme);
    });

    const handleStorageChange = (changes: any) => {
      if (changes.theme) {
        setTheme(changes.theme);
        document.body.setAttribute('data-theme', changes.theme);
      }
    };
    StorageProvider.onChanged(handleStorageChange);
  }, []);

  // Simple state router
  let pageContent;
  switch (currentPage) {
    case 'home':
      pageContent = <Home onOpenWorkflow={(id) => { setActiveWorkflowId(id); setCurrentPage('editor'); }} />;
      break;
    case 'editor':
      pageContent = <WorkflowEditor workflowId={activeWorkflowId} onBack={() => setCurrentPage('home')} />;
      break;
    case 'brand':
      pageContent = <BrandEditor onBack={() => setCurrentPage('home')} />;
      break;
    case 'settings':
      pageContent = <Settings onBack={() => setCurrentPage('home')} />;
      break;
    default:
      pageContent = <Home onOpenWorkflow={(id) => { setActiveWorkflowId(id); setCurrentPage('editor'); }} />;
  }

  return (
    <div className={`container studio-theme-${theme}`}>
      <header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img src="/icon.png" alt="logo" style={{ width: '32px', height: '32px' }} />
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '700', letterSpacing: '-0.5px' }}>Learning Content Creation Studio</h2>
        </div>
        <div className="nav-links">
          <button onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL('src/dashboard/index.html') })}>Dashboard</button>
          <button onClick={() => setCurrentPage('home')}>Home</button>
          <button onClick={() => setCurrentPage('brand')}>Brand</button>
          <button onClick={() => setCurrentPage('settings')}>Settings</button>
        </div>
      </header>
      <main style={{ flex: 1, overflowY: 'auto' }}>
        {pageContent}
      </main>
    </div>
  );
}
