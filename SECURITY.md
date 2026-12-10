# Security Policy

## Reporting a Vulnerability

If you discover a security issue in **envCraft**, please report it responsibly via GitHub Security Advisories or by opening a minimal issue without posting sensitive credentials.

## Best Practices

- Never commit real `.env`, `.env.local`, or `.env.backups/` files to version control.
- Keep `GEMINI_API_KEY` in `.env.local` or `.env` (both gitignored) and never expose envCraft beyond `localhost` without network-level access controls.
- Use `.env.example` with redacted placeholders when sharing configuration templates.
