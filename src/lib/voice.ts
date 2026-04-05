/**
 * Platinum Voice Service: STT & TTS
 * Integrated Voice In (Speech-to-Text) and Speechify (Text-to-Speech)
 */

export class VoiceService {
    private static recognition: any = null;

    /**
     * Text-to-Speech (Speechify style)
     */
    static speak(text: string, rate: number = 1.0, pitch: number = 1.0) {
        if (!window.speechSynthesis) return;
        
        // Cancel previous
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = rate;
        utterance.pitch = pitch;
        
        // Find a professional voice if available
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Premium'));
        if (preferredVoice) utterance.voice = preferredVoice;

        window.speechSynthesis.speak(utterance);
    }

    /**
     * Speech-to-Text (Voice In style)
     */
    static async startListening(onResult: (text: string) => void, onError: (err: any) => void) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            onError('Speech Recognition not supported in this browser.');
            return;
        }

        if (this.recognition) {
            this.recognition.stop();
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';

        this.recognition.onresult = (event: any) => {
            const transcript = Array.from(event.results)
                .map((result: any) => result[0])
                .map((result: any) => result.transcript)
                .join('');
            onResult(transcript);
        };

        this.recognition.onerror = (event: any) => {
            if (event.error === 'not-allowed') {
                // Open our special permission page
                chrome.tabs.create({ url: 'src/permissions/index.html' });
            }
            onError(event.error);
        };

        this.recognition.start();
    }

    static stopListening() {
        if (this.recognition) {
            this.recognition.stop();
            this.recognition = null;
        }
    }
}
