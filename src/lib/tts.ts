import { StorageProvider } from './storage-provider';

/**
 * Multilingual TTS Ecosystem (Phase 20 - Platinum Update)
 * 
 * Supports:
 * 1. Native Browser TTS (Free, Private, Zero-Config)
 * 2. ElevenLabs (High-Fidelity, Professional)
 * 3. Sarvam AI (Indic Language Specialty - Bulbul:v3)
 */

export type TtsProvider = 'native' | 'elevenlabs' | 'sarvam' | 'none';

export interface TtsConfig {
  provider: TtsProvider;
  elevenLabsKey?: string;
  elevenLabsVoiceId?: string;
  sarvamApiKey?: string;
  sarvamLanguageCode?: string;
}

export const TtsService = {
  /**
   * Main entry point for speech generation.
   * Returns a Blob URL for high-fidelity providers, 
   * or triggers native playback.
   */
  async generateSpeech(text: string, config: TtsConfig): Promise<string | null> {
    if (config.provider === 'none') return null;

    switch (config.provider) {
      case 'native':
        this.speakNative(text);
        return null; // Native doesn't return a file, it just plays

      case 'elevenlabs':
        return await this.speakElevenLabs(text, config);

      case 'sarvam':
        return await this.speakSarvam(text, config);

      default:
        return null;
    }
  },

  /**
   * Native Browser SpeechSynthesis (Free)
   */
  speakNative(text: string) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel(); // Stop any pending speech
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Auto-detect a good voice if possible
    const voices = window.speechSynthesis.getVoices();
    const premiumVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Premium'));
    if (premiumVoice) utterance.voice = premiumVoice;

    window.speechSynthesis.speak(utterance);
  },

  /**
   * ElevenLabs TTS (Professional)
   */
  async speakElevenLabs(text: string, config: TtsConfig): Promise<string | null> {
    if (!config.elevenLabsKey || !config.elevenLabsVoiceId) {
      throw new Error('ElevenLabs API Key and Voice ID are required.');
    }

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${config.elevenLabsVoiceId}`, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'xi-api-key': config.elevenLabsKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: { stability: 0.5, similarity_boost: 0.5 }
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail?.status || 'ElevenLabs API Error');
    }

    const blob = await response.blob();
    return URL.createObjectURL(blob);
  },

  /**
   * Sarvam AI TTS (Indic Specialty)
   */
  async speakSarvam(text: string, config: TtsConfig): Promise<string | null> {
    if (!config.sarvamApiKey) {
      throw new Error('Sarvam API Key is required.');
    }

    const response = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'api-subscription-key': config.sarvamApiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: [text],
        target_language_code: config.sarvamLanguageCode || 'hi-IN',
        speaker: 'meera', // Popular default Sarvam voice
        model: 'bulbul:v3'
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Sarvam AI API Error');
    }

    const data = await response.json();
    if (!data.audios?.[0]) throw new Error('No audio returned from Sarvam AI');

    // Sarvam returns base64
    const audioData = data.audios[0];
    const blob = await (await fetch(`data:audio/wav;base64,${audioData}`)).blob();
    return URL.createObjectURL(blob);
  },

  /**
   * Helper to fetch current config from StorageProvider
   */
  async getConfig(): Promise<TtsConfig> {
    const result = await StorageProvider.get([
      'ttsProvider', 'elevenLabsKey', 'elevenLabsVoiceId', 'sarvamApiKey', 'sarvamLanguageCode'
    ]);
    return {
      provider: result.ttsProvider || 'native',
      elevenLabsKey: result.elevenLabsKey,
      elevenLabsVoiceId: result.elevenLabsVoiceId,
      sarvamApiKey: result.sarvamApiKey,
      sarvamLanguageCode: result.sarvamLanguageCode
    };
  }
};
