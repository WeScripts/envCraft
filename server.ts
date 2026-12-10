import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  ALLOWED_PROFILES,
  isAllowedProfile,
  parseEnvContent,
  serializeEnvItems,
} from './src/lib/envUtils.js';
import type { EnvProfile } from './src/types/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load local env vars without overriding process-level secrets
dotenv.config({ path: path.resolve(__dirname, '.env.local') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  const envExamplePath = path.resolve(__dirname, '.env.example');
  const backupsDir = path.resolve(__dirname, '.env.backups');

  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  const defaultEnvPath = path.resolve(__dirname, '.env');
  if (!fs.existsSync(defaultEnvPath)) {
    fs.writeFileSync(
      defaultEnvPath,
      '# Environment Variables\nPORT=3000\nNODE_ENV=development\nAPP_TITLE="envCraft App"\n',
      'utf8'
    );
  }
  if (!fs.existsSync(envExamplePath)) {
    fs.writeFileSync(
      envExamplePath,
      '# Example Environment Variables\nPORT=3000\nNODE_ENV=development\nAPP_TITLE="envCraft App"\n',
      'utf8'
    );
  }

  function resolveProfile(rawProfile: unknown): EnvProfile | null {
    if (rawProfile === undefined || rawProfile === null || rawProfile === '') {
      return '.env';
    }
    return isAllowedProfile(rawProfile) ? rawProfile : null;
  }

  function getProfilePath(profile: EnvProfile): string {
    return path.resolve(__dirname, profile);
  }

  function isValidEnvFilename(filename: string): boolean {
    return filename === '.env' || filename.startsWith('.env.') || filename.endsWith('.env');
  }

  function resolveTargetFile(
    rawProfile: unknown,
    rawFilePath: unknown
  ): {
    ok: true;
    label: string;
    targetPath: string;
    examplePath: string;
    isCustomPath: boolean;
  } | { ok: false; error: string } {
    if (typeof rawFilePath === 'string' && rawFilePath.trim()) {
      const resolved = path.resolve(__dirname, rawFilePath.trim());
      const base = path.basename(resolved);
      if (!isValidEnvFilename(base)) {
        return {
          ok: false,
          error: 'Custom file path must target a .env file (e.g. .env, .env.local, or *.env)',
        };
      }
      if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
        return { ok: false, error: 'Target path is a directory, not a file' };
      }
      if (!fs.existsSync(path.dirname(resolved))) {
        return { ok: false, error: `Parent directory does not exist: ${path.dirname(resolved)}` };
      }
      const siblingExample = path.join(path.dirname(resolved), '.env.example');
      return {
        ok: true,
        label: resolved,
        targetPath: resolved,
        examplePath: fs.existsSync(siblingExample) ? siblingExample : envExamplePath,
        isCustomPath: true,
      };
    }

    const profile = resolveProfile(rawProfile);
    if (!profile) {
      return { ok: false, error: 'Invalid environment profile' };
    }
    return {
      ok: true,
      label: profile,
      targetPath: getProfilePath(profile),
      examplePath: envExamplePath,
      isCustomPath: false,
    };
  }

  function createBackup(filePath: string, label: string): string | null {
    if (!fs.existsSync(filePath)) return null;
    const timestamp = new Date().toISOString().replace(/[:/]/g, '-').replace('T', '_').split('.')[0];
    const safeLabel = path.basename(label).replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\./, '') || 'env';
    const backupName = `${safeLabel}_${timestamp}.bak`;
    const backupPath = path.join(backupsDir, backupName);
    fs.copyFileSync(filePath, backupPath);

    // Keep only last 30 backups
    const backups = fs
      .readdirSync(backupsDir)
      .filter((f) => f.endsWith('.bak'))
      .sort()
      .reverse();
    if (backups.length > 30) {
      backups.slice(30).forEach((b) => {
        try {
          fs.unlinkSync(path.join(backupsDir, b));
        } catch {
          // ignore cleanup errors
        }
      });
    }
    return backupName;
  }

  // API: List available profiles
  app.get('/api/env/profiles', (_req, res) => {
    try {
      const profiles = ALLOWED_PROFILES.map((name) => {
        const p = getProfilePath(name);
        const exists = fs.existsSync(p);
        let variableCount = 0;
        if (exists) {
          const items = parseEnvContent(fs.readFileSync(p, 'utf8'));
          variableCount = items.filter((i) => !i.isEmptyLine && !i.isCommentLine && i.key).length;
        }
        return { name, exists, variableCount };
      });
      res.json({ success: true, profiles });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Get .env (profile or custom filePath) and .env.example content & parsed items
  app.get('/api/env', (req, res) => {
    try {
      const resolved = resolveTargetFile(req.query.profile, req.query.filePath);
      if (!resolved.ok) {
        return res.status(400).json({ success: false, error: resolved.error });
      }
      const envContent = fs.existsSync(resolved.targetPath)
        ? fs.readFileSync(resolved.targetPath, 'utf8')
        : '';
      const exampleContent = fs.existsSync(resolved.examplePath)
        ? fs.readFileSync(resolved.examplePath, 'utf8')
        : '';

      res.json({
        success: true,
        profile: resolved.label,
        filePath: resolved.targetPath,
        isCustomPath: resolved.isCustomPath,
        exists: fs.existsSync(resolved.targetPath),
        envContent,
        exampleContent,
        envItems: parseEnvContent(envContent),
        exampleItems: parseEnvContent(exampleContent, 'ex'),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Save .env (profile or custom filePath) content (creates backup automatically)
  app.post('/api/env', (req, res) => {
    try {
      const { content, items, profile: rawProfile, filePath: rawFilePath } = req.body;
      const resolved = resolveTargetFile(rawProfile, rawFilePath);
      if (!resolved.ok) {
        return res.status(400).json({ success: false, error: resolved.error });
      }

      let textToSave = '';
      if (typeof content === 'string') {
        textToSave = content;
      } else if (Array.isArray(items)) {
        textToSave = serializeEnvItems(items);
      } else {
        return res.status(400).json({ success: false, error: 'Invalid content or items provided' });
      }

      createBackup(resolved.targetPath, resolved.label);
      fs.writeFileSync(resolved.targetPath, textToSave, 'utf8');

      res.json({
        success: true,
        profile: resolved.label,
        filePath: resolved.targetPath,
        isCustomPath: resolved.isCustomPath,
        message: `${resolved.label} saved successfully`,
        envContent: textToSave,
        envItems: parseEnvContent(textToSave),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Update .env.example
  app.post('/api/env/example', (req, res) => {
    try {
      const { content } = req.body;
      if (typeof content !== 'string') {
        return res.status(400).json({ success: false, error: 'Content string is required' });
      }
      fs.writeFileSync(envExamplePath, content, 'utf8');
      res.json({
        success: true,
        exampleContent: content,
        exampleItems: parseEnvContent(content, 'ex'),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Get list of backups
  app.get('/api/env/backups', (_req, res) => {
    try {
      const files = fs
        .readdirSync(backupsDir)
        .filter((f) => f.endsWith('.bak'))
        .sort()
        .reverse()
        .map((filename) => {
          const filePath = path.join(backupsDir, filename);
          const stats = fs.statSync(filePath);
          return {
            filename,
            createdAt: stats.mtime,
            size: stats.size,
            content: fs.readFileSync(filePath, 'utf8'),
          };
        });

      res.json({ success: true, backups: files });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Restore backup (path-traversal safe + pre-restore snapshot)
  app.post('/api/env/restore', (req, res) => {
    try {
      const { filename, profile: rawProfile, filePath: rawFilePath } = req.body;
      const resolved = resolveTargetFile(rawProfile, rawFilePath);
      if (!resolved.ok) {
        return res.status(400).json({ success: false, error: resolved.error });
      }
      if (
        typeof filename !== 'string' ||
        !filename ||
        path.basename(filename) !== filename ||
        !filename.endsWith('.bak')
      ) {
        return res.status(400).json({ success: false, error: 'Invalid backup filename' });
      }

      const backupPath = path.resolve(backupsDir, filename);
      if (!backupPath.startsWith(backupsDir + path.sep) || !fs.existsSync(backupPath)) {
        return res.status(404).json({ success: false, error: 'Backup not found' });
      }

      createBackup(resolved.targetPath, resolved.label);

      const content = fs.readFileSync(backupPath, 'utf8');
      fs.writeFileSync(resolved.targetPath, content, 'utf8');

      res.json({
        success: true,
        profile: resolved.label,
        filePath: resolved.targetPath,
        isCustomPath: resolved.isCustomPath,
        message: `Restored backup ${filename} into ${resolved.label}`,
        envContent: content,
        envItems: parseEnvContent(content),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: AI Assistant - Generate, Audit, or Suggest Missing .env using Gemini
  app.post('/api/env/ai', async (req, res) => {
    try {
      const { action, prompt, currentEnv, exampleEnv } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(400).json({
          success: false,
          error: 'Gemini API Key is not configured. Please set GEMINI_API_KEY in .env or Settings > Secrets.',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      let systemInstruction = '';
      let userPrompt = '';

      if (action === 'generate') {
        systemInstruction =
          'You are an expert DevOps and Full-Stack engineer. Given a user request for environment variables or a tech stack, generate a production-grade `.env` file complete with helpful comments and secure default placeholders. Return ONLY valid `.env` file content (plain text or formatted with comments). Do not include markdown code block wrappers.';
        userPrompt = `Generate environment variables for: ${prompt}`;
      } else if (action === 'audit') {
        systemInstruction =
          'You are a senior security engineer auditing environment configuration files. Analyze the provided `.env` content for missing security flags (e.g., strong secrets, production flags, CORS origins, rate limits) and potential secret exposures. Provide a clear, actionable markdown report with suggestions and recommendations.';
        userPrompt = `Audit this .env file:\n\`\`\`\n${currentEnv}\n\`\`\``;
      } else if (action === 'suggest_missing') {
        systemInstruction =
          'You are a DevOps assistant. Given an existing `.env` and an `.env.example`, identify missing variables in `.env` that are present in `.env.example` or required for common services, and generate additions. Return ONLY the new variables as `.env` format lines.';
        userPrompt = `Current .env:\n${currentEnv}\n\n.env.example:\n${exampleEnv || '(none)'}\n\nTask: Suggest missing variables or improvements.`;
      } else {
        return res.status(400).json({ success: false, error: 'Invalid AI action' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
        },
      });

      res.json({
        success: true,
        result: response.text || '',
      });
    } catch (err: any) {
      console.error('Gemini AI error:', err);
      res.status(500).json({ success: false, error: err.message || 'AI request failed' });
    }
  });

  // Export API
  app.post('/api/env/export', (req, res) => {
    try {
      const { items, format } = req.body;
      if (!Array.isArray(items)) {
        return res.status(400).json({ success: false, error: 'Items required' });
      }

      const validItems = items.filter((i) => !i.isEmptyLine && !i.isCommentLine && i.key);

      if (format === 'json') {
        const obj: Record<string, string> = {};
        validItems.forEach((i) => {
          obj[i.key] = i.value;
        });
        return res.json({
          success: true,
          filename: 'env.json',
          data: JSON.stringify(obj, null, 2),
          mime: 'application/json',
        });
      }

      const formatComment = (cmt: string) => {
        const t = cmt.trim();
        return t.startsWith('#') ? t : `# ${t}`;
      };

      if (format === 'yaml') {
        let yamlStr = '# Environment Variables\n';
        items.forEach((i) => {
          if (i.isEmptyLine) {
            yamlStr += '\n';
          } else if (i.isCommentLine) {
            yamlStr += `${formatComment(i.comment || i.rawLine || '')}\n`;
          } else if (i.key) {
            if (i.comment) yamlStr += `${formatComment(i.comment)}\n`;
            yamlStr += `${i.key}: "${String(i.value).replace(/"/g, '\\"')}"\n`;
          }
        });
        return res.json({ success: true, filename: 'env.yaml', data: yamlStr, mime: 'text/yaml' });
      }

      if (format === 'docker') {
        const dockerStr = serializeEnvItems(items);
        return res.json({ success: true, filename: '.env.docker', data: dockerStr, mime: 'text/plain' });
      }

      if (format === 'shell') {
        let shStr = '#!/bin/bash\n# Export environment variables\n';
        validItems.forEach((i) => {
          shStr += `export ${i.key}="${String(i.value).replace(/"/g, '\\"')}"\n`;
        });
        return res.json({ success: true, filename: 'export_env.sh', data: shStr, mime: 'application/x-sh' });
      }

      const envText = serializeEnvItems(items);
      res.json({ success: true, filename: '.env', data: envText, mime: 'text/plain' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`envCraft server running on http://localhost:${port}`);
  });
}

startServer();
