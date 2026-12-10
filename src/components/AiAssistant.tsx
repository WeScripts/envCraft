import React, { useState } from 'react';
import { Copy, Plus, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';
import type { AiAction } from '../types/env';
import { Button, Card } from './ui';

interface AiAssistantProps {
  aiPrompt: string;
  setAiPrompt: (prompt: string) => void;
  aiLoading: boolean;
  aiResult: string;
  onRunAi: (action: AiAction) => void;
  onCopyResult: () => void;
  onApplyGenerated: () => void;
}

export function AiAssistant({
  aiPrompt,
  setAiPrompt,
  aiLoading,
  aiResult,
  onRunAi,
  onCopyResult,
  onApplyGenerated,
}: AiAssistantProps) {
  const [aiTab, setAiTab] = useState<AiAction>('generate');

  return (
    <Card className="p-5 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Gemini AI Configuration &amp; Security Assistant
            </h2>
            <p className="text-xs text-zinc-500">
              Generate production `.env` setups, suggest missing keys, or audit security hygiene.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200/80 dark:border-zinc-800 text-xs self-start sm:self-auto">
          {(['generate', 'suggest_missing', 'audit'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setAiTab(tab)}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                aiTab === tab
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {tab === 'generate'
                ? 'Generate'
                : tab === 'suggest_missing'
                  ? 'Suggest Missing'
                  : 'Security Audit'}
            </button>
          ))}
        </div>
      </div>

      {aiTab === 'generate' && (
        <div className="flex flex-col gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Describe your tech stack or project requirements
            </label>
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              rows={3}
              placeholder="e.g. Next.js app with Supabase DB, OpenAI API key, Redis caching, and Stripe webhooks"
              className="w-full text-xs p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/20 dark:focus:ring-zinc-100/25"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Server-side Gemini SDK</span>
            </div>

            <Button variant="primary" size="md" loading={aiLoading} onClick={() => onRunAi('generate')}>
              {!aiLoading && <Sparkles className="w-3.5 h-3.5" />}
              <span>{aiLoading ? 'Generating...' : 'Generate .env Variables'}</span>
            </Button>
          </div>
        </div>
      )}

      {aiTab === 'suggest_missing' && (
        <div className="flex flex-col gap-3.5">
          <p className="text-xs text-zinc-500">
            Compare your active profile against <span className="font-mono">.env.example</span> and
            suggest missing or recommended variables.
          </p>
          <div className="flex justify-end">
            <Button
              variant="primary"
              size="md"
              loading={aiLoading}
              onClick={() => onRunAi('suggest_missing')}
            >
              {!aiLoading && <Wand2 className="w-3.5 h-3.5" />}
              <span>{aiLoading ? 'Analyzing...' : 'Suggest Missing Variables'}</span>
            </Button>
          </div>
        </div>
      )}

      {aiTab === 'audit' && (
        <div className="flex flex-col gap-3.5">
          <p className="text-xs text-zinc-500">
            Analyze your current `.env` configuration for exposed secrets, missing security flags, or
            best-practice gaps.
          </p>
          <div className="flex justify-end">
            <Button variant="primary" size="md" loading={aiLoading} onClick={() => onRunAi('audit')}>
              {!aiLoading && <ShieldCheck className="w-3.5 h-3.5" />}
              <span>{aiLoading ? 'Auditing...' : 'Run Security Audit'}</span>
            </Button>
          </div>
        </div>
      )}

      {aiResult && (
        <div className="flex flex-col gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              AI Response
            </h3>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={onCopyResult}>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </Button>
              {aiTab !== 'audit' && (
                <Button variant="primary" size="sm" onClick={onApplyGenerated}>
                  <Plus className="w-3 h-3" />
                  <span>Apply to Editor</span>
                </Button>
              )}
            </div>
          </div>

          <pre className="p-4 bg-zinc-950 text-zinc-100 rounded-lg font-mono text-xs overflow-x-auto leading-relaxed border border-zinc-800 whitespace-pre-wrap">
            {aiResult}
          </pre>
        </div>
      )}
    </Card>
  );
}
