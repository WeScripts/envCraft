import React, { useState } from 'react';
import { Copy, Plus, RefreshCw, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';
import type { AiAction } from '../types/env';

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
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-50 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Gemini AI Configuration & Security Assistant
            </h2>
            <p className="text-xs text-slate-500">
              Generate production `.env` setups, suggest missing keys, or audit security hygiene.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs self-start sm:self-auto">
          <button
            onClick={() => setAiTab('generate')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              aiTab === 'generate'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Generate
          </button>
          <button
            onClick={() => setAiTab('suggest_missing')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              aiTab === 'suggest_missing'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Suggest Missing
          </button>
          <button
            onClick={() => setAiTab('audit')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              aiTab === 'audit'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Security Audit
          </button>
        </div>
      </div>

      {aiTab === 'generate' && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Describe your tech stack or project requirements
            </label>
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              rows={3}
              placeholder="e.g. Next.js app with Supabase DB, OpenAI API key, Redis caching, and Stripe webhooks"
              className="w-full text-xs p-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Powered by Gemini 4 Hydrogen server-side SDK</span>
            </div>

            <button
              onClick={() => onRunAi('generate')}
              disabled={aiLoading}
              className="px-5 py-2.5 text-xs font-semibold bg-pink-600 hover:bg-pink-500 text-white rounded-xl shadow-md shadow-pink-500/25 transition-all flex items-center gap-2"
            >
              {aiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{aiLoading ? 'Generating...' : 'Generate .env Variables'}</span>
            </button>
          </div>
        </div>
      )}

      {aiTab === 'suggest_missing' && (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-slate-500">
            Compare your active profile against <span className="font-mono">.env.example</span> and
            suggest missing or recommended variables.
          </p>
          <div className="flex justify-end">
            <button
              onClick={() => onRunAi('suggest_missing')}
              disabled={aiLoading}
              className="px-5 py-2.5 text-xs font-semibold bg-pink-600 hover:bg-pink-500 text-white rounded-xl shadow-md shadow-pink-500/25 transition-all flex items-center gap-2"
            >
              {aiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              <span>{aiLoading ? 'Analyzing...' : 'Suggest Missing Variables'}</span>
            </button>
          </div>
        </div>
      )}

      {aiTab === 'audit' && (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-slate-500">
            Analyze your current `.env` configuration for exposed secrets, missing security flags, or
            best-practice gaps.
          </p>
          <div className="flex justify-end">
            <button
              onClick={() => onRunAi('audit')}
              disabled={aiLoading}
              className="px-5 py-2.5 text-xs font-semibold bg-pink-600 hover:bg-pink-500 text-white rounded-xl shadow-md shadow-pink-500/25 transition-all flex items-center gap-2"
            >
              {aiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>{aiLoading ? 'Auditing...' : 'Run Security Audit'}</span>
            </button>
          </div>
        </div>
      )}

      {aiResult && (
        <div className="flex flex-col gap-3 mt-2 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              AI Response
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={onCopyResult}
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </button>
              {aiTab !== 'audit' && (
                <button
                  onClick={onApplyGenerated}
                  className="px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Apply to Editor</span>
                </button>
              )}
            </div>
          </div>

          <pre className="p-4 bg-slate-900 text-pink-200 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed border border-slate-800 whitespace-pre-wrap">
            {aiResult}
          </pre>
        </div>
      )}
    </div>
  );
}
