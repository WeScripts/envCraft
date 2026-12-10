# Changelog

All notable changes to **envCraft** will be documented in this file.

## [1.0.0] - 2026-12-10

### Added
- Structured `.env` editor with search, secret masking, reordering, and full standalone/inline comment preservation.
- Multi-environment profile switching (`.env`, `.env.local`, `.env.development`, `.env.production`, `.env.test`).
- Custom `.env*` file path loader and editor via Path Bar with recent-path history.
- Upload / Import modal supporting drag-and-drop, file upload, and paste with merge or replace modes.
- `.env.example` diff & sync view (import missing variables or regenerate template with secret redaction).
- Real-time validation for duplicate keys, invalid key names, empty secrets, and unquoted whitespace.
- Automatic pre-save and pre-restore snapshots in `.env.backups/` with path-traversal-safe restore.
- Multi-format export (`.env`, `JSON`, `YAML`, `Docker`, `Shell`) and Gemini AI assistant.
