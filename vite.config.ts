import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { crx, defineManifest } from '@crxjs/vite-plugin';

const manifest = defineManifest({
  manifest_version: 3,
  name: "ProcessCaptureStudio",
  version: "1.0.0",
  description: "Free, open source, fully client-side process documentation tool",
  permissions: ["activeTab", "tabs", "storage", "sidePanel", "scripting", "alarms", "desktopCapture"],
  host_permissions: ["<all_urls>"],
  icons: {
    "16": "public/icon.png",
    "32": "public/icon.png",
    "48": "public/icon.png",
    "128": "public/icon.png"
  },
  action: {
    default_popup: "src/popup/popup.html",
    default_icon: "public/icon.png"
  },
  background: {
    service_worker: "src/background/service-worker.ts",
    type: "module"
  },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      js: ["src/content/recorder.ts", "src/content/overlay.ts", "src/content/player.ts"]
    }
  ],
  side_panel: {
    default_path: "src/sidepanel/index.html"
  },
  commands: {
    "toggle-recording": {
      "suggested_key": {
        "default": "Ctrl+Shift+R"
      },
      "description": "Start or stop recording"
    }
  }
});

export default defineConfig({
  plugins: [
    preact(),
    crx({ manifest })
  ],
  build: {
    rollupOptions: {
      input: {
        dashboard: 'src/dashboard/index.html',
        sidepanel: 'src/sidepanel/index.html',
        popup: 'src/popup/popup.html'
      }
    }
  }
});
