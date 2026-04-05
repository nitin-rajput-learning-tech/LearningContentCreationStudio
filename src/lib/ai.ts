import { StorageProvider } from './storage-provider';

/**
 * Multi-Provider AI Service (Strategic Upgrade)
 */

export type AiProvider = 'local' | 'gemini' | 'openai' | 'claude' | 'ollama' | 'none';

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model: string;
  ollamaUrl?: string;
}

declare global {
  interface Window {
    ai?: {
      createTextSession: () => Promise<any>;
    };
  }
}

async function useLocalAi(prompt: string): Promise<string | null> {
  if (typeof window !== 'undefined' && window.ai) {
    try {
      const session = await window.ai.createTextSession();
      const result = await session.prompt(prompt);
      return result;
    } catch (e) {
      console.warn('Local AI failed, will try cloud:', e);
    }
  }
  return null;
}

const PROVIDERS: Record<string, {
  buildUrl: (config: AiConfig) => string;
  buildBody: (prompt: string, config: AiConfig) => any;
  extractText: (data: any) => string;
  headers: (config: AiConfig) => Record<string, string>;
}> = {
  gemini: {
    buildUrl: (c) => `https://generativelanguage.googleapis.com/v1beta/models/${c.model || 'gemini-1.5-flash'}:generateContent?key=${c.apiKey}`,
    buildBody: (prompt) => ({ contents: [{ parts: [{ text: prompt }] }] }),
    extractText: (data) => data.candidates?.[0]?.content?.parts?.[0]?.text || '',
    headers: () => ({ 'Content-Type': 'application/json' }),
  },
  openai: {
    buildUrl: () => 'https://api.openai.com/v1/chat/completions',
    buildBody: (prompt, c) => ({ model: c.model || 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 512 }),
    extractText: (data) => data.choices?.[0]?.message?.content || '',
    headers: (c) => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${c.apiKey}` }),
  },
  claude: {
    buildUrl: () => 'https://api.anthropic.com/v1/messages',
    buildBody: (prompt, c) => ({ model: c.model || 'claude-3-5-haiku-latest', max_tokens: 512, messages: [{ role: 'user', content: prompt }] }),
    extractText: (data) => data.content?.[0]?.text || '',
    headers: (c) => ({ 'Content-Type': 'application/json', 'x-api-key': c.apiKey, 'anthropic-version': '2023-06-01' }),
  },
  ollama: {
    buildUrl: (c) => `${c.ollamaUrl || 'http://localhost:11434'}/api/generate`,
    buildBody: (prompt, c) => ({ model: c.model || 'llama3', prompt, stream: false }),
    extractText: (data) => data.response || '',
    headers: () => ({ 'Content-Type': 'application/json' }),
  }
};

async function callCloudAi(prompt: string, config: AiConfig): Promise<string> {
  const provider = PROVIDERS[config.provider];
  if (!provider) throw new Error(`Unknown AI provider: ${config.provider}`);

  const response = await fetch(provider.buildUrl(config), {
    method: 'POST',
    headers: provider.headers(config),
    body: JSON.stringify(provider.buildBody(prompt, config))
  });

  const data = await response.json();
  if (data.error) throw new Error(data.error.message || JSON.stringify(data.error));
  
  return provider.extractText(data).trim();
}

async function getAiConfig(): Promise<AiConfig> {
  const result = await StorageProvider.get(['aiProvider', 'geminiKey', 'openaiKey', 'claudeKey', 'ollamaUrl', 'aiModel']);
  const provider: AiProvider = result.aiProvider || (result.geminiKey ? 'gemini' : 'none');
  
  let apiKey = '';
  switch (provider) {
    case 'gemini': apiKey = result.geminiKey || ''; break;
    case 'openai': apiKey = result.openaiKey || ''; break;
    case 'claude': apiKey = result.claudeKey || ''; break;
  }

  return {
    provider,
    apiKey,
    model: result.aiModel || '',
    ollamaUrl: result.ollamaUrl || 'http://localhost:11434'
  };
}

export async function aiGenerate(prompt: string): Promise<string> {
  const localResult = await useLocalAi(prompt);
  if (localResult) return localResult.trim();
  const config = await getAiConfig();
  if (config.provider === 'none' || !config.apiKey) throw new Error('No AI configured');
  return callCloudAi(prompt, config);
}

export async function generateAiDescription(step: any, apiKey?: string): Promise<string> {
  const prompt = `
    You are a Strategic Process Documentation Expert at Google. 
    Transform this raw browser action into a high-level **BUSINESS INTENT** instruction. 
    
    CRITICAL: Focus on the "Why" and the "Business Goal", not just the "How". 
    Avoid tech-jargon like "DOM", "Selector", or "Input". 
    
    Action Type: ${step.type}
    Element Tag: ${step.element?.tagName || 'N/A'}
    Element Text/Context: ${step.element?.text || 'N/A'}
    Page Title: ${step.element?.pageTitle || 'N/A'}
    
    Example Input: Click Button "Submit" on a Search form.
    Example Output: Execute the search query to retrieve relevant results.
    
    Return ONLY the refined business instruction.
  `;

  if (apiKey) {
    const localResult = await useLocalAi(prompt);
    if (localResult) return localResult.trim();
    return callCloudAi(prompt, { provider: 'gemini', apiKey, model: 'gemini-1.5-flash' });
  }

  return aiGenerate(prompt);
}

export async function generateWorkflowSummary(workflow: any): Promise<string> {
    const stepTitles = workflow.steps.map((s: any, i: number) => `${i + 1}. ${s.title}`).join('\n');
    const prompt = `
      Summarize this business process into a 2-sentence executive overview for a corporate manual.
      Focus on the value delivered by completing these steps.
      
      Workflow Title: ${workflow.title}
      Steps:
      ${stepTitles}
      
      Return ONLY the 2-sentence summary.
    `;
  
    try {
      return await aiGenerate(prompt);
    } catch (e) {
      return `This process covers the end-to-end steps for "${workflow.title}" to ensure operational consistency.`;
    }
}

export async function generateAiQuiz(step: any, apiKey?: string): Promise<any> {
    const prompt = `
      You are an Educational Designer. Generate a professional multiple-choice training question to test **Process Mastery** of this step.
      
      Step Title: ${step.title}
      Step Description: ${step.description}
      
      Return ONLY a JSON object:
      { "question": "Critical thinking question?", "options": ["Choice A", "Choice B", "Choice C"], "answerIndex": 0 }
    `;

    try {
      let text: string;
      if (apiKey) {
        const localResult = await useLocalAi(prompt);
        text = localResult || await callCloudAi(prompt, { provider: 'gemini', apiKey, model: 'gemini-1.5-flash' });
      } else {
        text = await aiGenerate(prompt);
      }
      const jsonStr = text.replace(/```json|```/g, '').trim();
      return JSON.parse(jsonStr);
    } catch (err) {
      console.error('Quiz Generation failed:', err);
      return { question: 'Error generating mastery check.', options: ['Retry'], answerIndex: 0 };
    }
}
