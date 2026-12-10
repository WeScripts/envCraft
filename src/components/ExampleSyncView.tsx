import React from 'react';
import { CheckCircle2, Copy, Plus, RefreshCw, AlertTriangle } from 'lucide-react';
import type { EnvItem, EnvProfile, ExampleDiff } from '../types/env';

interface ExampleSyncViewProps {
  activeProfile: EnvProfile;
  exampleContent: string;
  diff: ExampleDiff;
  onCopyExample: () => void;
  onAddMissingToEnv: (missing: EnvItem[]) => void;
  onSyncEnvToExample: () => void;
}

export function ExampleSyncView({
  activeProfile,
  exampleContent,
  diff,
  onCopyExample,
  onAddMissingToEnv,
  onSyncEnvToExample,
}: ExampleSyncViewProps) {
  return (
    <div className="flex flex-col gap-6">
      {/* Diff Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p className="text-xs text-slate-500">Matched Keys</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {diff.matchedCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Present in both {activeProfile} and .env.example
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Missing in {activeProfile}</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
              {diff.missingInEnv.length}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Defined in .env.example only</p>
          </div>
          {diff.missingInEnv.length > 0 && (
            <button
              onClick={() => onAddMissingToEnv(diff.missingInEnv)}
              className="px-3 py-1.5 text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-xl hover:bg-amber-100 flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Import Missing</span>
            </button>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Undocumented in .env.example</p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
              {diff.extraInEnv.length}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Present in {activeProfile} only</p>
          </div>
          <button
            onClick={onSyncEnvToExample}
            className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:bg-indigo-100 flex items-center gap-1 shrink-0"
            title="Regenerate .env.example from current profile with secret values redacted"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Update Template</span>
          </button>
        </div>
      </div>

      {/* Missing / Extra Lists */}
      {(diff.missingInEnv.length > 0 || diff.extraInEnv.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {diff.missingInEnv.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-900/60 p-4 shadow-sm">
              <h3 className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Missing from {activeProfile}</span>
              </h3>
              <ul className="space-y-1.5">
                {diff.missingInEnv.map((item) => (
                  <li
                    key={item.id}
                    className="text-xs font-mono text-slate-700 dark:text-slate-300 flex items-center justify-between bg-amber-50/50 dark:bg-amber-950/20 px-2.5 py-1.5 rounded-lg"
                  >
                    <span className="font-semibold">{item.key}</span>
                    <span className="text-slate-400 truncate max-w-[180px]">{item.value || '(empty)'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {diff.extraInEnv.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 p-4 shadow-sm">
              <h3 className="text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Extra in {activeProfile} (not in .env.example)</span>
              </h3>
              <ul className="space-y-1.5">
                {diff.extraInEnv.map((item) => (
                  <li
                    key={item.id}
                    className="text-xs font-mono text-slate-700 dark:text-slate-300 bg-indigo-50/50 dark:bg-indigo-950/20 px-2.5 py-1.5 rounded-lg"
                  >
                    {item.key}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Template Reference */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Template Reference (.env.example)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Template schema outlining recommended variables for this application.
            </p>
          </div>
          <button
            onClick={onCopyExample}
            className="px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Example</span>
          </button>
        </div>

        <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed border border-slate-800">
          {exampleContent || '# No example content'}
        </pre>
      </div>
    </div>
  );
}
