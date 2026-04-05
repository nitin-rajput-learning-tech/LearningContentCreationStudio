# Design System: Learning Content Creation Studio (Platinum Edition)

## 1. Visual Theme & Atmosphere
The Studio must project **Hacker-Grade Authority** combined with **Enterprise Stability**. The atmosphere is "Studio Minimal" — high-density information architecture with "Art Gallery Airy" breathing room for content. 

- **Density**: Cockpit Dense (8/10) for editors, Gallery Airy (4/10) for dashboards.
- **Variance**: Asymmetric layouts for Hero headers; strict alignment for step data.
- **Motion**: Cinematic Choreography (Spring Physics) for transition states.

## 2. Color Palette & Roles
We use a **Bipolar Neutrals Engine** to support the hacker-favored Dark Mode by default.

### 🌑 Dark Pro (Default)
- **Canvas Zinc-950**: `#020617` — Primary background
- **Surface Zinc-900**: `#09090b` — Step cards and editor panels
- **Pure White**: `#f8fafc` — Primary headers and titles
- **Charcoal Muted**: `#94a3b8` — Secondary labels and metadata
- **Glass Border**: `rgba(255, 255, 255, 0.08)` — Subtle 1px dividing lines

### ⚪ Gallery Light (Toggle)
- **Canvas White**: `#f8fafc` — Primary background
- **Pure Surface**: `#ffffff` — Cards and elevated components
- **Charcoal Ink**: `#0f172a` — High-contrast primary text
- **Muted Slate**: `#64748b` — Descriptions and secondary info
- **Whisper Border**: `rgba(15, 23, 42, 0.1)` — Structural separators

### 🟣 Singular Accent
- **Studio Violet**: `#8b5cf6` — High-contrast singular accent.
- **Forbidden**: No "AI Purple" neon glows. No saturated primary blue. No pure black `#000000`.

## 3. Typography Architecture
We enforce a geometric, authoritative font stack. **Inter is Banned.**
- **Display/Headlines**: `Outfit` — Geometric, track-tight (-0.02em), weight 700.
- **Body/System**: `Outfit` — Weight 400/500, relaxed leading (1.6).
- **Pro Metrics**: `JetBrains Mono` — For step numbers, doc IDs, and performance stats.

## 4. Layout Principles (Zero Slop)
- **Zero-Copy Spatial Zones**: Every element has at least 1rem of "Air Gap". No overlapping components or text-on-image overflows.
- **Asymmetric Heroes**: Dashboard headers are left-aligned with asymmetric metadata on the right.
- **Mobile First**: All multi-column layouts collapse to single-column below 768px.

## 5. Motion Philosophy
All interactions use **Hardware Accelerated** transforms.
- **Spring Physics**: `stiffness: 100, damping: 20` for premium weight.
- **Cascade Reveals**: Step lists must "waterfall" in sequence (20ms staggered delay) to show system liveliness.
- **Perpetual Micro-Loops**: Active recording dots use a subtle `scale (0.95 -> 1.05)` breath state.

## 6. Anti-Patterns (Banned AI Clichés)
- **NEVER** use emojis in professional metadata.
- **NEVER** use Pure Black (#000000).
- **NEVER** use Neon/Outer Glow shadow effects.
- **NEVER** use "Next-Gen", "Seamless", or "Empower" in UI copy.
- **NEVER** use generic placeholder names ("Acme", "Sample Workflow").
