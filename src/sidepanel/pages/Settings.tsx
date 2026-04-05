import { useState, useEffect } from 'preact/hooks';
import { StorageProvider } from '../../lib/storage-provider';

type AiProvider = 'local' | 'gemini' | 'openai' | 'claude' | 'ollama' | 'none';

export function Settings({ onBack }: { onBack: () => void }) {
  const [delayedStart, setDelayedStart] = useState(0);
  const [pdfSettings, setPdfSettings] = useState({ format: 'a4', orientation: 'portrait' });
  const [aiProvider, setAiProvider] = useState<AiProvider>('local');
  const [geminiKey, setGeminiKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [claudeKey, setClaudeKey] = useState('');
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [aiModel, setAiModel] = useState('');
  const [gammaApiKey, setGammaApiKey] = useState('');
  const [autoPii, setAutoPii] = useState(false);
  const [videoFormat, setVideoFormat] = useState<'gif' | 'webm'>('gif');
  const [includeQuiz, setIncludeQuiz] = useState(true);
  const [ttsProvider, setTtsProvider] = useState<string>('native');
  const [elevenLabsKey, setElevenLabsKey] = useState('');
  const [elevenLabsVoiceId, setElevenLabsVoiceId] = useState('');
  const [sarvamApiKey, setSarvamApiKey] = useState('');
  const [sarvamLanguageCode, setSarvamLanguageCode] = useState('hi-IN');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    StorageProvider.get([
      'delayedStart', 'pdfSettings', 'aiProvider', 'geminiKey', 'openaiKey', 'claudeKey', 
      'ollamaUrl', 'aiModel', 'gammaApiKey', 'autoPii', 'videoFormat', 'includeQuiz',
      'ttsProvider', 'elevenLabsKey', 'elevenLabsVoiceId', 'sarvamApiKey', 'sarvamLanguageCode', 'theme'
    ]).then((result) => {
      if (result.delayedStart !== undefined) setDelayedStart(Number(result.delayedStart));
      if (result.pdfSettings) setPdfSettings(result.pdfSettings as { format: string; orientation: string; });
      if (result.aiProvider) setAiProvider(result.aiProvider as AiProvider);
      if (result.geminiKey) setGeminiKey(String(result.geminiKey));
      if (result.openaiKey) setOpenaiKey(String(result.openaiKey));
      if (result.claudeKey) setClaudeKey(String(result.claudeKey));
      if (result.ollamaUrl) setOllamaUrl(String(result.ollamaUrl));
      if (result.aiModel) setAiModel(String(result.aiModel));
      if (result.gammaApiKey) setGammaApiKey(String(result.gammaApiKey));
      if (result.autoPii !== undefined) setAutoPii(Boolean(result.autoPii));
      if (result.videoFormat) setVideoFormat(result.videoFormat as 'gif' | 'webm');
      if (result.includeQuiz !== undefined) setIncludeQuiz(Boolean(result.includeQuiz));
      if (result.ttsProvider) setTtsProvider(String(result.ttsProvider));
      if (result.elevenLabsKey) setElevenLabsKey(String(result.elevenLabsKey));
      if (result.elevenLabsVoiceId) setElevenLabsVoiceId(String(result.elevenLabsVoiceId));
      if (result.sarvamApiKey) setSarvamApiKey(String(result.sarvamApiKey));
      if (result.sarvamLanguageCode) setSarvamLanguageCode(String(result.sarvamLanguageCode));
      if (result.theme) setTheme(result.theme as 'dark' | 'light');
    });
  }, []);

  const save = (items: Record<string, any>) => StorageProvider.set(items);

  const savePdfSetting = (key: string, val: string) => {
    const newSettings = { ...pdfSettings, [key]: val };
    setPdfSettings(newSettings);
    save({ pdfSettings: newSettings });
  };

  const saveDelayedStart = (val: number) => { setDelayedStart(val); save({ delayedStart: val }); };
  const toggleAutoPii = (val: boolean) => { setAutoPii(val); save({ autoPii: val }); };
  const saveVideoFormat = (val: 'gif' | 'webm') => { setVideoFormat(val); save({ videoFormat: val }); };
  const toggleIncludeQuiz = (val: boolean) => { setIncludeQuiz(val); save({ includeQuiz: val }); };

  const MODEL_HINTS: Record<string, string[]> = {
    gemini: ['gemini-1.5-flash (fast, free)', 'gemini-1.5-pro (powerful)', 'gemini-2.0-flash'],
    openai: ['gpt-4o-mini (cheap)', 'gpt-4o (powerful)', 'gpt-4-turbo'],
    claude: ['claude-3-5-haiku-latest (fast)', 'claude-sonnet-4-20250514 (balanced)'],
    ollama: ['llama3 (local)', 'mistral (local)', 'gemma2 (local)'],
  };

  const exportData = async () => {
    const allData = await StorageProvider.get(null as any);
    const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learning_content_creation_studio_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (event: any) => {
        try {
          const data = JSON.parse(event.target.result);
          await StorageProvider.set(data);
          alert('Data imported successfully! Refreshing...');
          window.location.reload();
        } catch (err) {
          alert('Import failed: Invalid JSON file.');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px', gap: '8px' }}>
        <button className="btn btn-secondary" onClick={onBack}>&larr; Back</button>
        <h3 style={{ margin: 0 }}>Settings</h3>
      </div>

      <div className="card">
        <h4>Recording Settings</h4>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px' }}>Delayed Start (Seconds)</label>
          <input 
            type="number" 
            min="0" 
            max="10" 
            value={delayedStart} 
            onInput={(e: any) => saveDelayedStart(parseInt(e.target.value) || 0)}
            style={{ width: '100%', padding: '8px' }}
          />
        </div>

        <div style={{ marginBottom: '16px', borderTop: '1px solid var(--surface-border)', paddingTop: '16px' }}>
          <h4>Studio Appearance</h4>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px' }}>
            Choose your aesthetic. Dark Pro is recommended for performance and low eye-strain.
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
             <button 
               className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`} 
               style={{ flex: 1 }}
               onClick={() => { setTheme('dark'); save({ theme: 'dark' }); }}
             >
               🌑 Dark Pro
             </button>
             <button 
               className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`} 
               style={{ flex: 1 }}
               onClick={() => { setTheme('light'); save({ theme: 'light' }); }}
             >
               ⚪ Gallery Light
             </button>
          </div>
        </div>

        <div style={{ marginBottom: '16px', borderTop: '1px solid var(--surface-border)', paddingTop: '16px' }}>
          <h4>🧠 Intelligence Engine</h4>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px' }}>
            <strong>Default: Chrome Built-in AI (Gemini Nano)</strong>. Fast, 100% Free, and completely private on your device.
          </p>

          <details style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid var(--surface-border)' }}>
             <summary style={{ cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>🔧 Advanced Cloud AI Overlays (Optional)</summary>
             <div style={{ paddingTop: '12px' }}>
               <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px' }}>Cloud AI Priority</label>
               <select 
                 value={aiProvider} 
                 onInput={(e: any) => { setAiProvider(e.target.value); save({ aiProvider: e.target.value }); }}
                 style={{ width: '100%', padding: '8px', marginBottom: '12px' }}
               >
                 <option value="local">🆓 Use Native AI (Recommended)</option>
                 <option value="gemini">☁️ Google Gemini (API Key)</option>
                 <option value="openai">☁️ OpenAI / ChatGPT (API Key)</option>
                 <option value="claude">☁️ Anthropic Claude (API Key)</option>
                 <option value="ollama">🏠 Ollama (Self-Hosted, Free)</option>
               </select>
             </div>
          </details>

          {aiProvider === 'gemini' && (
            <div>
              <input type="password" placeholder="Gemini API Key..." value={geminiKey} 
                onInput={(e: any) => { setGeminiKey(e.target.value); save({ geminiKey: e.target.value }); }}
                style={{ width: '100%', padding: '8px', marginBottom: '4px' }} />
              <p style={{ fontSize: '11px', color: '#666' }}>
                <a href="https://aistudio.google.com/app/apikey" target="_blank" style={{ color: '#0066A7' }}>Get a free Gemini key here</a>
              </p>
            </div>
          )}
          {aiProvider === 'openai' && (
            <div>
              <input type="password" placeholder="OpenAI API Key (sk-...)..." value={openaiKey} 
                onInput={(e: any) => { setOpenaiKey(e.target.value); save({ openaiKey: e.target.value }); }}
                style={{ width: '100%', padding: '8px', marginBottom: '4px' }} />
              <p style={{ fontSize: '11px', color: '#666' }}>
                <a href="https://platform.openai.com/api-keys" target="_blank" style={{ color: '#0066A7' }}>Get an OpenAI key here</a>
              </p>
            </div>
          )}
          {aiProvider === 'claude' && (
            <div>
              <input type="password" placeholder="Claude API Key..." value={claudeKey} 
                onInput={(e: any) => { setClaudeKey(e.target.value); save({ claudeKey: e.target.value }); }}
                style={{ width: '100%', padding: '8px', marginBottom: '4px' }} />
              <p style={{ fontSize: '11px', color: '#666' }}>
                <a href="https://console.anthropic.com/" target="_blank" style={{ color: '#0066A7' }}>Get a Claude key here</a>
              </p>
            </div>
          )}

          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #eee' }}>
            <h4 style={{ margin: '0 0 8px 0' }}>📢 Narration & TTS Hub</h4>
            <p style={{ fontSize: '11px', color: '#666', marginBottom: '12px' }}>
              Generate professional voiceovers for your learning content.
            </p>
            
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px' }}>TTS Provider</label>
            <select 
              value={ttsProvider} 
              onInput={(e: any) => { setTtsProvider(e.target.value); save({ ttsProvider: e.target.value }); }}
              style={{ width: '100%', padding: '8px', marginBottom: '12px' }}
            >
              <option value="native">🆓 Browser Native (Free, offline voices)</option>
              <option value="elevenlabs">☁️ ElevenLabs (Professional High-Fidelity)</option>
              <option value="sarvam">☁️ Sarvam AI (Indic Language Specialty)</option>
              <option value="none">🔇 No Narration</option>
            </select>

            {ttsProvider === 'elevenlabs' && (
              <div>
                <input type="password" placeholder="ElevenLabs API Key..." value={elevenLabsKey} 
                  onInput={(e: any) => { setElevenLabsKey(e.target.value); save({ elevenLabsKey: e.target.value }); }}
                  style={{ width: '100%', padding: '8px', marginBottom: '8px' }} />
                <input type="text" placeholder="Voice ID (e.g., 21m00Tcm4llvDq8...)" value={elevenLabsVoiceId} 
                  onInput={(e: any) => { setElevenLabsVoiceId(e.target.value); save({ elevenLabsVoiceId: e.target.value }); }}
                  style={{ width: '100%', padding: '8px', marginBottom: '4px' }} />
                <p style={{ fontSize: '11px', color: '#666' }}>
                  <a href="https://elevenlabs.io/app/voice-lab" target="_blank" style={{ color: '#0066A7' }}>Get your API Key and Voice ID here</a>
                </p>
              </div>
            )}

            {ttsProvider === 'sarvam' && (
              <div>
                <input type="password" placeholder="Sarvam API Key (api-subscription-key)..." value={sarvamApiKey} 
                  onInput={(e: any) => { setSarvamApiKey(e.target.value); save({ sarvamApiKey: e.target.value }); }}
                  style={{ width: '100%', padding: '8px', marginBottom: '8px' }} />
                <select 
                  value={sarvamLanguageCode} 
                  onInput={(e: any) => { setSarvamLanguageCode(e.target.value); save({ sarvamLanguageCode: e.target.value }); }}
                  style={{ width: '100%', padding: '8px', marginBottom: '4px' }}
                >
                  <option value="hi-IN">Hindi (hi-IN)</option>
                  <option value="bn-IN">Bengali (bn-IN)</option>
                  <option value="kn-IN">Kannada (kn-IN)</option>
                  <option value="ml-IN">Malayalam (ml-IN)</option>
                  <option value="mr-IN">Marathi (mr-IN)</option>
                  <option value="ta-IN">Tamil (ta-IN)</option>
                  <option value="te-IN">Telugu (te-IN)</option>
                  <option value="gu-IN">Gujarati (gu-IN)</option>
                  <option value="pa-IN">Punjabi (pa-IN)</option>
                </select>
                <p style={{ fontSize: '11px', color: '#666' }}>
                  <a href="https://dashboard.sarvam.ai/" target="_blank" style={{ color: '#0066A7' }}>Manage Sarvam API Keys</a>
                </p>
              </div>
            )}
          </div>

          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #eee' }}>
            <h4 style={{ margin: '0 0 8px 0' }}>📂 External Integrations</h4>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px' }}>Gamma.app API Key</label>
            <input 
              type="password" 
              placeholder="Gamma API Key (sk-gamma-...)" 
              value={gammaApiKey} 
              onInput={(e: any) => { setGammaApiKey(e.target.value); save({ gammaApiKey: e.target.value }); }}
              style={{ width: '100%', padding: '8px', marginBottom: '4px' }} 
            />
            <p style={{ fontSize: '11px', color: '#666' }}>
              <a href="https://gamma.app/settings/account" target="_blank" style={{ color: '#0066A7' }}>Get your Gamma API key (Pro/Team required)</a>
            </p>
          </div>

          {aiProvider === 'ollama' && (
            <div>
              <input type="text" placeholder="Ollama URL (default: http://localhost:11434)" value={ollamaUrl} 
                onInput={(e: any) => { setOllamaUrl(e.target.value); save({ ollamaUrl: e.target.value }); }}
                style={{ width: '100%', padding: '8px', marginBottom: '4px' }} />
              <p style={{ fontSize: '11px', color: '#666' }}>
                Self-hosted AI. <a href="https://ollama.com/" target="_blank" style={{ color: '#0066A7' }}>Install Ollama (free)</a>
              </p>
            </div>
          )}
          {aiProvider === 'local' && (
            <div style={{ padding: '10px', background: '#e8f5e9', borderRadius: '6px', fontSize: '12px', borderLeft: '4px solid #4caf50' }}>
              <strong>🆓 Zero Cost AI!</strong> Chrome's built-in Gemini Nano runs entirely on your device. No API key needed, no data leaves your machine.
            </div>
          )}
          {aiProvider === 'none' && (
            <div style={{ padding: '10px', background: '#fff3e0', borderRadius: '6px', fontSize: '12px', borderLeft: '4px solid #ff9800' }}>
              <strong>✏️ Manual Mode</strong> — You'll type step descriptions yourself. AI features (auto-describe, quiz generation) will be disabled.
            </div>
          )}

          {['gemini', 'openai', 'claude', 'ollama'].includes(aiProvider) && (
            <div style={{ marginTop: '12px' }}>
              <label style={{ fontSize: '12px' }}>Model (optional override)</label>
              <input type="text" placeholder="Leave empty for default" value={aiModel}
                onInput={(e: any) => { setAiModel(e.target.value); save({ aiModel: e.target.value }); }}
                style={{ width: '100%', padding: '8px', marginBottom: '4px' }} />
              <div style={{ fontSize: '10px', color: '#999' }}>
                Suggested: {(MODEL_HINTS[aiProvider] || []).join(', ')}
              </div>
            </div>
          )}
        </div>


        <div style={{ marginBottom: '16px', borderTop: '1px solid #eee', paddingTop: '16px' }}>
          <h4>Security & Privacy</h4>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={autoPii} 
              onChange={(e: any) => toggleAutoPii(e.target.checked)} 
            />
            <span>Auto-redact PII on capture</span>
          </label>
          <p style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>
            Automatically detects and obscures emails and credit cards in captured text.
          </p>
        </div>

        <div style={{ marginBottom: '16px', borderTop: '1px solid #eee', paddingTop: '16px' }}>
          <h4>Multimedia & Training</h4>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '12px' }}>Action Burst Format (Tool 17)</label>
            <select value={videoFormat} onInput={(e: any) => saveVideoFormat(e.target.value)} style={{ width: '100%', padding: '8px' }}>
              <option value="gif">Animated GIF (Portable)</option>
              <option value="webm">WebM Video (High Res)</option>
            </select>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={includeQuiz} 
              onChange={(e: any) => toggleIncludeQuiz(e.target.checked)} 
            />
            <span>Include AI Knowledge Checks (Tool 20)</span>
          </label>
        </div>

        <div style={{ borderTop: '1px solid #eee', paddingTop: '16px' }}>
          <h4>Global PDF Defaults</h4>
          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '12px' }}>Format</label>
              <select value={pdfSettings.format} onInput={(e: any) => savePdfSetting('format', e.target.value)} style={{ width: '100%', padding: '8px' }}>
                <option value="a4">A4 Default</option>
                <option value="a5">A5</option>
                <option value="legal">Legal</option>
                <option value="letter">US Letter</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '12px' }}>Orientation</label>
              <select value={pdfSettings.orientation} onInput={(e: any) => savePdfSetting('orientation', e.target.value)} style={{ width: '100%', padding: '8px' }}>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #eee', paddingTop: '16px' }}>
          <h4>Manual Cloud Sync (JSON)</h4>
          <p style={{ fontSize: '11px', color: '#666', marginBottom: '12px' }}>
            Move your data between the Extension and the PWA. Export your data to a file, then import it on the other platform.
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={exportData}>📤 Export Data</button>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={importData}>📥 Import Data</button>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #eee', paddingTop: '16px' }}>
          <h4>Shortcuts</h4>
          <p style={{ fontSize: '14px' }}>
            Current shortcut: <strong>Ctrl+Shift+R</strong> (Start/Stop Recording)
          </p>
          <button 
            className="btn btn-secondary" 
            style={{ width: '100%' }}
            onClick={() => {
               if (typeof chrome !== 'undefined' && chrome.tabs) {
                 chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
               } else {
                 alert('Shortcuts are managed by your OS for PWAs.');
               }
            }}
          >
            Manage Shortcuts
          </button>
        </div>
      </div>
    </div>
  );
}
