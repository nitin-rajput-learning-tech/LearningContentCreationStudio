/**
 * Universal Capture Service
 * Handles Tab Capture (Extension) vs Display Media (PWA)
 */

let activeStream: MediaStream | null = null;
let activeVideo: HTMLVideoElement | null = null;

export const CaptureService = {
  isExtension: typeof chrome !== 'undefined' && !!chrome.tabs,

  /**
   * Initializes a persistent stream for PWA mode.
   * Call this when the "Start Capture" button is clicked.
   */
  async startPwaSession(): Promise<void> {
    if (this.isExtension) return;
    if (activeStream) return;

    try {
      activeStream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'browser' },
        audio: false
      });
      activeVideo = document.createElement('video');
      activeVideo.srcObject = activeStream;
      await activeVideo.play();

      activeStream.getVideoTracks()[0].onended = () => {
        this.stopPwaSession();
      };
    } catch (err) {
      console.error('Failed to start PWA session:', err);
      throw err;
    }
  },

  stopPwaSession(): void {
    if (activeStream) {
      activeStream.getTracks().forEach(t => t.stop());
      activeStream = null;
      activeVideo = null;
    }
  },

  /**
   * Capture the current view.
   */
  async captureView(): Promise<string> {
    if (this.isExtension) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ type: 'CAPTURE_TAB' }, (response) => {
          if (response?.dataUrl) resolve(response.dataUrl);
          else reject(new Error('Extension capture failed'));
        });
      });
    } else {
      // PWA Mode: Use persistent stream if available, otherwise prompt
      if (!activeStream || !activeVideo) {
        await this.startPwaSession();
      }

      if (!activeVideo) throw new Error('No active video for capture');

      const canvas = document.createElement('canvas');
      canvas.width = activeVideo.videoWidth;
      canvas.height = activeVideo.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(activeVideo, 0, 0);
      
      const dataUrl = canvas.toDataURL('image/png');
      return dataUrl;
    }
  },

  /**
   * Capture a 2-second "Action Burst" (Motion documentation)
   */
  async captureActionBurst(format: 'gif' | 'webm' = 'gif'): Promise<string> {
    if (this.isExtension) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ type: 'RECORD_VIDEO_BITE', format }, (response) => {
          if (response?.videoDataUrl) resolve(response.videoDataUrl);
          else reject(new Error('Extension burst failed'));
        });
      });
    } else {
      // PWA implementation using persistent stream
      if (!activeStream) await this.startPwaSession();
      if (!activeStream) throw new Error('No active stream for burst');

      const mediaRecorder = new MediaRecorder(activeStream, { mimeType: 'video/webm' });
      const chunks: Blob[] = [];

      return new Promise((resolve) => {
        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorder.onstop = async () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        };
        mediaRecorder.start();
        setTimeout(() => mediaRecorder.stop(), 2000);
      });
    }
  }
};
