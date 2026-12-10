# envCraft — Pro `.env` Editor & AI Config Assistant

envCraft is a local-first environment variable manager built with React 19, Vite, Tailwind CSS, Express, and the Google GenAI SDK.

## Features

- **Structured `.env` Editor**: Add, edit, reorder, search, and delete variables and standalone/inline comments while preserving comment formatting.
- **Multi-Environment Profiles**: Switch between `.env`, `.env.local`, `.env.development`, `.env.production`, and `.env.test`.
- **Custom File Path Editing**: Open, edit, validate, backup, and save any `.env*` file on disk via the Path Bar.
- **Upload / Import**: Drag-and-drop, upload, or paste `.env` content to **merge** or **replace** variables.
- **`.env.example` Diff & Sync**: Inspect matched, missing, and undocumented keys, import missing variables, or regenerate `.env.example` with secrets redacted.
- **Real-Time Validation**: Flags duplicate keys, invalid key names, empty secret values, and unquoted whitespace.
- **Automatic Backups & Restore**: Creates snapshots in `.env.backups/` before every save or restore.
- **Multi-Format Export**: Export configurations as `.env`, `JSON`, `YAML`, `Docker`, or `Shell` scripts.
- **AI Assistant**: Generate `.env` templates, suggest missing variables, or run security hygiene audits using Gemini (`GEMINI_API_KEY`).

## Getting Started

**Prerequisites:** Node.js

1. Install dependencies:
   ```bash
   npm install
   ```
2. (Optional) Set `GEMINI_API_KEY` in `.env.local` or `.env` to enable the AI Assistant.
3. Start development server:
   ```bash
   npm run dev
   ```
4. Build and run production server:
   ```bash
   npm run build
   npm start
   ```
