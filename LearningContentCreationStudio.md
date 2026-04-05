# Learning Content Creation Studio
## Product Requirements Document (Platinum Edition)
**Version:** 1.0
**Author:** Nitin Rajput
**Date:** April 2026
**Licence:** MIT (open source)
**Distribution:** GitHub Releases + Chrome Web Store

---

## 1. Product overview

Learning Content Creation Studio is a professional, enterprise-grade, fully client-side process documentation tool delivered as a Chrome Extension. It enables users to record browser workflows, auto-generate step-by-step guides with Local-First AI, and export them into high-fidelity formats like SCORM 1.2, PDF, and Word — without server-side data extraction or subscription fees.

---

## 2. Problem statement

Every major process documentation tool (Tango, Scribe, Guidde) locks core features behind paid subscriptions, stores user data on their servers, and produces no output that a learning management system can natively track. Learning Content Creation Studio solves this by providing a free, self-contained, open-source alternative that runs 100% in the user's browser.

---

## 3. Goals

- **100x Value Architected**: Zero-cost, high-performance content engine.
- **Privacy First**: All data stays on the user's machine.
- **AI-Powered**: Uses Chrome Gemini Nano for local, private description generation.
- **Enterprise Ready**: Exports SCORM 1.2 packages and branded PDFs.
- **Developer Ready**: Export to Playwright automation scripts.
- **Studio Aesthetics**: Premium Glassmorphism UI with Dark Pro defaults.

---

## 4. Non-goals

- No server-side telemetry or analytics.
- No mandatory cloud accounts.
- No feature gating or paywalls.
- No slow, non-virtualized UI (supports 1000+ steps with high performance).

---

## 5. Target users

| User | Context |
|------|---------|
| L&D professionals | Need to document software processes as training materials and upload to an LMS |
| Operations teams | Document internal SOPs without a budget for SaaS tools |
| IT / helpdesk | Create how-to guides for software rollouts |
| Freelance instructional designers | Build client deliverables without per-seat licensing |
| Open source contributors | Fork and extend for their own organisation's needs |

---

## 6. Delivery format

### Primary: Chrome Extension (Manifest V3)
- Works in Chrome 114+ and Edge 114+
- Installed from the Chrome Web Store (free listing) or loaded unpacked from a GitHub Release zip
- No admin rights required
- No runtime dependencies — everything bundled

### Secondary: Portable desktop companion (Phase 6)
- Built with Tauri 2
- Single portable `.exe` (Windows), `.app` (macOS), binary (Linux)
- No installer, no admin prompt
- Adds capture of desktop applications (not just browser tabs)
- Distributed via GitHub Releases

---

## 7. Tech stack

| Layer | Technology | Reason |
|-------|-----------|--------|
| Build | Vite 5 + TypeScript | Fast, tree-shaken, MV3-compatible multi-entry build |
| UI | Preact + htm | 3 KB React-compatible — keeps bundle under 2 MB |
| Styling | Vanilla CSS + CSS custom properties | No Tailwind JIT complexity; brand tokens via CSS vars |
| Storage | IndexedDB via `idb` (1.9 KB) | Handles large base64 screenshot data without quota issues |
| Chrome APIs | Manifest V3 — Side Panel API, tabs, scripting, storage | Modern APIs; Side Panel stays open while recording |
| PDF export | jsPDF (bundled, ~200 KB) | Client-side PDF; no Puppeteer, no server |
| SCORM export | JSZip (bundled, ~100 KB) | In-browser ZIP creation |
| Word export | docx (bundled, tree-shaken) | `.docx` generation without server |
| Desktop app | Tauri 2 | Tiny binary, no admin, uses system WebView2 |
| CI | GitHub Actions | Auto-build and release on version tags |
| Testing | Vitest | Unit tests for export and DOM extraction logic |

**Target bundle size:** under 2 MB total for the extension.

---

## 8. Core features

### 8.1 Capture

- One-click start/stop recording from the toolbar popup.
- Records: mouse clicks, keyboard input (field value + field label), dropdown selections, page navigations, significant scrolls.
- On each action: captures a full-page screenshot using `chrome.tabs.captureVisibleTab`.
- Extracts smart step text from the DOM without AI:
  - Priority order: `aria-label` → `title` attribute → nearest `<label>` text → `placeholder` → element `textContent` (max 60 chars) → `name` attribute → `tagName`
  - Step title format: "Click [smart text]" / "Type in [field label]" / "Select [value] from [field]" / "Navigate to [page title]"
- Visual recording indicator: pulsing red dot overlay on the page.
- Highlight ring briefly appears around each clicked element.
- Captures are stored entirely in IndexedDB on the user's machine.
- Ignores clicks inside the extension's own UI.

### 8.2 Workflow editor (Side Panel)

- Side Panel stays open throughout recording and editing — does not close on page click.
- Step list view: all steps in order with thumbnail, step number, title, and description.
- Drag-to-reorder steps.
- Inline editing: click any step title or description to edit.
- Screenshot editor per step:
  - Annotation layer: draw highlight boxes, arrows, callout text bubbles, circles.
  - Blur tool: drag a rectangle over any area of the screenshot to create a blur zone (for sensitive data).
  - Crop/zoom: set a crop region so the export focuses on the relevant UI area.
- Add a custom step (text and optional manual screenshot).
- Delete or duplicate any step.
- Auto-saves to IndexedDB on every change.

### 8.3 Brand editor

- Workspace name.
- Logo upload (PNG/SVG, stored as base64 in IndexedDB).
- Primary colour (hex picker).
- Accent colour (hex picker).
- Background colour (hex picker).
- Font family: Inter / Montserrat / Roboto / Open Sans / System default.
- Footer text.
- Live preview card updates in real time.
- Save as global default (applies to all new exports unless overridden per workflow).
- Each workflow can have its own brand override.

### 8.4 Exports

All exports are generated entirely in the browser. The user clicks a button and the file downloads to their machine. No server, no upload.

#### HTML
- Single self-contained `.html` file.
- All screenshots embedded as base64 `<img>` tags.
- All CSS inlined with brand custom properties.
- Responsive layout with keyboard navigation (arrow keys between steps).
- Print-friendly `@media print` stylesheet.
- Embeddable in Moodle via Label/Text resource or `<iframe>`.
- Works with no internet connection after download.

#### Markdown
- Standard `.md` file with screenshots in a `/screenshots/` subfolder.
- Exported as a `.zip` containing the `.md` and all image files.
- Compatible with Notion, Confluence, GitHub, Obsidian, any Markdown renderer.

#### PDF
- Generated with jsPDF in the browser — no server.
- Paper size: A4 or US Letter (user selects in export panel).
- Cover page: workflow title, date, workspace logo.
- One section per step: step number, title, description, screenshot.
- Page numbers and branded footer on every page.

#### SCORM 1.2
- Generates a `.zip` with `imsmanifest.xml` at the ZIP root (Moodle requirement).
- `imsmanifest.xml` generated from workflow metadata (title, identifier, mastery score).
- `index.html` is the HTML export with SCORM API calls injected.
- `scormdriver.js` bundled — standard SCORM 1.2 API bridge (findAPI, LMSInitialize, LMSSetValue, LMSFinish).
- Marks `cmi.core.lesson_status = 'completed'` when learner reaches the last step.
- Records `cmi.core.score.raw` and `cmi.core.session_time`.
- Mastery score: configurable in export panel (default: 70).
- Optional end quiz: user can add questions per step in the editor; quiz presented on final screen before completion is committed.
- Pre-packaging validation:
  - `imsmanifest.xml` is at ZIP root
  - All `href` values in manifest resolve to files present in the ZIP
  - `<organizations default="...">` attribute is set
  - `masteryscore` is a valid number
  - Launch file exists
- Compatible with: Moodle 4.x, SCORM Cloud, TalentLMS, LearnUpon, Docebo.

#### Word (.docx)
- Generated with the `docx` npm library bundled into the extension.
- Cover page with title, date, logo.
- Numbered heading per step (H1 = step number, H2 = step title).
- Screenshot as inline image (from base64 to ArrayBuffer).
- Description text in body.
- Branded footer with workspace name and date.
- Brand font applied to all text.

### 8.5 Workflow library

- Home screen lists all saved workflows with thumbnail, title, date, step count.
- Search by title.
- Sort by date created, date modified, title.
- Delete workflow (with confirmation).
- Duplicate workflow.
- Export any workflow from the list without opening the editor.

---

## 9. Data model

All data is stored locally in IndexedDB. Nothing is transmitted externally.

```
Workflow
  id                string        UUID
  title             string
  description       string
  createdAt         number        Unix timestamp
  updatedAt         number        Unix timestamp
  status            enum          recording | editing | published
  steps             Step[]
  brand             BrandConfig   snapshot of brand at last export
  tags              string[]

Step
  id                string        UUID
  order             number
  type              enum          click | type | scroll | navigate | custom
  title             string        auto-generated from DOM context
  description       string        user-editable
  screenshotDataUrl string        base64 PNG
  element
    selector        string        CSS selector
    tagName         string
    text            string
    boundingRect    DOMRect
    pageUrl         string
    pageTitle       string
  annotations       Annotation[]
  blurZones         BlurZone[]

Annotation
  id                string
  type              enum          highlight | arrow | callout | circle
  x, y              number        position as % of screenshot width/height
  width, height     number        size as % (for highlight, circle)
  text              string        callout label text
  color             string        hex

BlurZone
  id                string
  x, y              number        position as % of screenshot
  width, height     number        size as %

BrandConfig
  workspaceName     string
  logoDataUrl       string        base64 or empty
  primaryColor      string        hex, default #0066A7
  accentColor       string        hex
  backgroundColor   string        hex
  fontFamily        string        Inter | Montserrat | Roboto | OpenSans | System
  footerText        string
```

---

## 10. Permissions (manifest.json)

```json
"permissions": ["activeTab", "tabs", "storage", "sidePanel", "scripting"]
"host_permissions": ["<all_urls>"]
```

Justification for Chrome Web Store review:
- `activeTab` + `tabs` — required to capture screenshots of the active tab during recording.
- `storage` — required to persist recording state (start/stop flag) between popup and content script.
- `sidePanel` — required to open the editor panel alongside any tab.
- `scripting` — required to inject the content script that listens for click/input events.
- `<all_urls>` — required because users document processes on any website.

No permissions are used for data collection. All data remains on-device.

---

## 11. Build phases

### Phase 1 — Extension scaffold + capture engine
Deliverables: `manifest.json`, TypeScript types, DOM context extractor, IndexedDB storage module, content script recorder, visual overlay, background service worker, toolbar popup, Vite build config.
Done when: Load unpacked, record 5 clicks on any site, confirm 5 steps with screenshots appear in IndexedDB.

### Phase 2 — Side Panel UI + workflow editor
Deliverables: Preact app in Side Panel, home screen (workflow list), step editor (reorder, edit, annotate, blur), auto-save.
Done when: Record workflow, drag steps to reorder, edit a title, add an annotation, close and reopen panel — all changes persist.

### Phase 3 — Brand editor
Deliverables: Brand editor page, colour pickers, logo upload, font selector, live preview, global default save.
Done when: Set brand, open a different workflow, brand settings load correctly. Live preview updates in real time.

### Phase 4 — Export engine
Deliverables: HTML, Markdown, PDF (jsPDF), SCORM 1.2 (JSZip + scormdriver.js + imsmanifest), Word (docx) — all client-side. Export panel UI with format selector and options.
Done when: Export one 5-step workflow to all five formats. Upload SCORM zip to Moodle → loads, tracks completion. Open HTML offline → works. Open PDF → branded cover page and screenshots present.

### Phase 5 — GitHub release + open source distribution
Deliverables: README, CONTRIBUTING, MIT licence, GitHub Actions CI (lint + test on PR), GitHub Actions release (build + zip + create Release on tag), Chrome Web Store listing assets, GitHub Pages docs site.
Done when: Push tag `v0.1.0` → Action builds and creates GitHub Release with `.zip` → download zip → load unpacked → records and exports correctly.

### Phase 6 — Portable Tauri desktop companion (optional)
Deliverables: Tauri 2 app wrapping same Preact UI, desktop screen/window capture, portable binary build (no installer, no admin), system tray icon, global hotkey, GitHub Release binaries for Windows / macOS / Linux.
Done when: Double-click `.exe` on Windows (no admin prompt), record workflow in a desktop app (e.g. XAMPP), export SCORM, upload to Moodle.

---

## 12. File structure

```
processcapturestudio/
├── src/
│   ├── background/
│   │   └── service-worker.ts
│   ├── content/
│   │   ├── recorder.ts
│   │   └── overlay.ts
│   ├── popup/
│   │   ├── popup.html
│   │   └── popup.ts
│   ├── sidepanel/
│   │   ├── index.html
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   ├── WorkflowEditor.tsx
│   │   │   ├── BrandEditor.tsx
│   │   │   └── ExportPanel.tsx
│   │   └── components/
│   │       ├── StepCard.tsx
│   │       ├── AnnotationLayer.tsx
│   │       ├── BlurTool.tsx
│   │       └── DragList.tsx
│   ├── lib/
│   │   ├── storage.ts
│   │   ├── dom-context.ts
│   │   ├── screenshot.ts
│   │   ├── brand.ts
│   │   └── export/
│   │       ├── html.ts
│   │       ├── markdown.ts
│   │       ├── pdf.ts
│   │       ├── scorm.ts
│   │       ├── word.ts
│   │       └── scorm-assets/
│   │           ├── scormdriver.js
│   │           └── manifest-template.xml
│   └── types/
│       ├── workflow.ts
│       └── brand.ts
├── tests/
│   ├── dom-context.test.ts
│   ├── export-html.test.ts
│   ├── export-scorm.test.ts
│   └── export-word.test.ts
├── manifest.json
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── release.yml
├── docs/
│   ├── how-it-works.md
│   ├── export-formats.md
│   ├── scorm-in-moodle.md
│   └── brand-customisation.md
├── LICENSE
├── README.md
└── CONTRIBUTING.md
```

---

## 13. Open source distribution checklist

- [ ] GitHub repo: `processcapturestudio` — public, MIT licence
- [ ] README: one-command install (Web Store) + load-unpacked instructions
- [ ] Chrome Web Store: free listing
- [ ] Edge Add-ons: cross-submit (same package)
- [ ] GitHub Releases: auto-built `.zip` on version tag via Actions
- [ ] GitHub Discussions: enabled for community Q&A
- [ ] Issue templates: bug report, feature request
- [ ] GitHub Projects: roadmap board with Phase 1–6 as milestones
- [ ] GitHub Pages: docs site auto-deployed from `/docs`

---

## 14. Success metrics

| Metric | Target (6 months post-launch) |
|--------|-------------------------------|
| GitHub stars | 500+ |
| Chrome Web Store installs | 1,000+ |
| Open issues closed | >80% within 30 days |
| SCORM exports confirmed working in Moodle | Community-verified in README |
| Forks with active commits | 5+ |

---

## 15. Competitive differentiation

| Capability | Tango | Scribe | Guidde | ProcessCaptureStudio |
|-----------|-------|--------|--------|---------------------|
| Free, no account | Free tier only | Free tier only | Free tier only | Always, fully |
| Self-hosted / on-device | No | No | No | Yes |
| Open source | No | No | No | Yes (MIT) |
| SCORM 1.2 export | No | No | No | Yes |
| Works offline | No | No | No | Yes |
| No data leaves device | No | No | No | Yes |
| Brand customisable | Paid | Paid | Partial | Always |
| No admin rights needed | Yes | Yes | Yes | Yes |
| Forkable | No | No | No | Yes |
| Desktop app (no install) | No | No | No | Phase 6 |
