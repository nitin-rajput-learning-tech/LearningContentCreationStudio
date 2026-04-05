<div align="center">
  <img src="public/icon.png" width="128" height="128" alt="ProcessCaptureStudio Logo">
  <h1>ProcessCaptureStudio</h1>
  <p><strong>Free, open source, fully client-side process documentation tool</strong></p>
</div>

ProcessCaptureStudio is a free, open-source, client-side, privacy-first Chrome Extension that empowers you to effortlessly document web-based workflows. It automatically generates step-by-step guides, complete with screenshots and annotations, and exports them into standard formats such as PDF, Word (.docx), HTML, Markdown, and even interactive SCORM 1.2 packages across LMS platforms.

## ✨ Features

- **Automated Workflow Capture:** Records clicks, typing, and navigation automatically.
- **Privacy First & Offline Ready:** Everything runs entirely client-side. No telemetry, no cloud servers analyzing your internal enterprise data.
- **Enterprise Grade Exports:**
  - Standard Document Exports: PDF & Microsoft Word (.docx).
  - Web & Documentation: Standalone HTML files and zipped Markdown + Images.
  - Learning Management Systems: SCORM 1.2 compatible zip packages.
- **Interactive Quizzes:** Turn ordinary steps into interactive knowledge checks via an embedded LMS bridge.
- **Redaction & Annotation Studio:** Built-in drawing tools to burn redacting black boxes or highlighting markers securely into your screenshots.
- **✨ 100x Value Features:**
  - **✨ 100x AI Engine**: Automated professional descriptions via Gemini and real-time PII redaction.
  - **▶️ In-App Tutorial Player**: Live, interactive guides that overlay directly on target tabs.
  - **🏢 Enterprise Dashboard**: A full-tab management hub for all your captured processes with high-end grid views.
  - **📖 Realistic Flipbook (FlipBatch)**: Convert any capture OR external PDF into a 3D digital book with page physics and audio ambience.
  - **🌿 Smart Branching**: Support for non-linear "Decision Steps" (If/Else logic) in all exports and the tutorial player.
  - **🤖 RPA Developer Export**: One-click Playwright automation script generation.
  - **🎓 SCORM 1.2 & PDF**: Full compatibility with LMS platforms and professional branded PDF exports.
- **Advanced Branding & Export:**
  - Upload custom logos.
  - Support for **A4, A5, Legal, Letter**, and **Custom PDF Dimensions**.
  - Toggle between **Portrait and Landscape** orientations for all deliverables.
- **Power User Features:**
  - **Keyboard Shortcuts:** Start/Stop recording with `Ctrl+Shift+R`.
  - **Delayed Recording:** Set a countdown timer before capture begins.
  - **Manual Capture:** Add screenshots manually or retake them for existing steps.

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- Local Chromium-based browser (Chrome, Edge, Brave)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/ProcessCaptureStudio.git
   cd ProcessCaptureStudio
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Build the extension:**
   ```bash
   npm run build
   ```
4. **Load into Chrome:**
   - Go to `chrome://extensions/`
   - Enable "Developer mode" in the top right corner.
   - Click "Load unpacked" and select the `dist/` directory inside this project folder.

## 📖 Usage

1. Open a new browser tab.
2. Click the ProcessCaptureStudio extension icon.
3. Click **Start Recording**.
4. Go through your workflow normally.
5. Click **Stop Recording** from the floating overlay.
6. A SidePanel will open allowing you to edit the steps, add SCORM Quiz Questions, mask sensitive screen information, configure your Brand settings, and Export the result.

## 🤝 Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**. Please refer to the [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## 📜 License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.
