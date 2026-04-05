# Contributing to Learning Content Creation Studio

First off, thank you for considering contributing to Learning Content Creation Studio! It's people like you that make Learning Content Creation Studio such a great tool for documentation generation.

## Development Workflow

1. **Fork the repository** on GitHub.
2. **Clone your fork** locally:
   `git clone https://github.com/nitin-rajput-learning-tech/LearningContentCreationStudio.git`
3. **Install dependencies**:
   `npm install`
4. **Create a new branch** for your feature or bugfix:
   `git checkout -b feature/your-feature-name`
5. **Run the development server**:
   `npm run dev`
   *Note: Load the extension unpacked in Developer Mode using the \`dist/\` output folder. HMR (Hot Module Replacement) is partially supported via CRXJS.*
6. **Commit your changes**: Provide clear, descriptive commit messages.
7. **Push to your fork** and submit a Pull Request!

## Code Style

- The project uses **TypeScript** exclusively. Ensure strict typing is maintained.
- Prefer **Preact Hooks** over class-based components.
- Avoid introducing massive NPM dependencies that bloat the client-side export bundles (specifically the JS injected via SCORM or HTML artifacts). Keep it lightweight!

## Filing Bugs

If you find a bug, please create an Issue and include:
1. Steps to reproduce the bug.
2. The browser version and OS.
3. Screenshots or error logs if applicable.
