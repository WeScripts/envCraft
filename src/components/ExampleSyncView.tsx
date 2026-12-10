import React from 'react';
import { AlertTriangle, CheckCircle2, Copy, Plus, RefreshCw } from 'lucide-react';
import type { EnvItem, ExampleDiff } from '../types/env';
import { Button, Card } from './ui';

interface ExampleSyncViewProps {
  activeLabel: string;
  exampleContent: string;
  diff: ExampleDiff;
  onCopyExample: () => void;
  onAddMissingToEnv: (missing: EnvItem[]) => void;
  onSyncEnvToExample: () => void;
}

export function ExampleSyncView({
  activeLabel,
  exampleContent,
  diff,
  onCopyExample,
  onAddMissingToEnv,
  onSyncEnvToExample,
}: ExampleSyncViewProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Matched Keys</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {diff.matchedCount}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Present in both {activeLabel} and .env.example
          </p>
        </Card>

        <Card className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-zinc-500">Missing in {activeLabel}</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
              {diff.missingInEnv.length}
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">Defined in .env.example only</p>
          </div>
          {diff.missingInEnv.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onAddMissingToEnv(diff.missingInEnv)}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Import Missing</span>
            </Button>
          )}
        </Card>

        <Card className="p-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-zinc-500">Undocumented in .env.example</p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              {diff.extraInEnv.length}
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">Present in {activeLabel} only</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={onSyncEnvToExample}
            title="Regenerate .env.example from current profile with secret values redacted"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Update Template</span>
          </Button>
        </Card>
      </div>

      {(diff.missingInEnv.length > 0 || diff.extraInEnv.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {diff.missingInEnv.length > 0 && (
            <Card className="p-4 border-amber-200 dark:border-amber-900/60">
              <h3 className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Missing from {activeLabel}</span>
              </h3>
              <ul className="space-y-1.5">
                {diff.missingInEnv.map((item) => (
                  <li
                    key={item.id}
                    className="text-xs font-mono text-zinc-700 dark:text-zinc-300 flex items-center justify-between bg-amber-50/50 dark:bg-amber-950/20 px-2.5 py-1.5 rounded-lg"
                  >
                    <span className="font-semibold">{item.key}</span>
                    <span className="text-zinc-400 truncate max-w-[180px]">
                      {item.value || '(empty)'}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {diff.extraInEnv.length > 0 && (
            <Card className="p-4">
              <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Extra in {activeLabel} (not in .env.example)</span>
              </h3>
              <ul className="space-y-1.5">
                {diff.extraInEnv.map((item) => (
                  <li
                    key={item.id}
                    className="text-xs font-mono text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/60 px-2.5 py-1.5 rounded-lg"
                  >
                    {item.key}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      <Card className="p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Template Reference (.env.example)
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Template schema outlining recommended variables for this application.
            </p>
          </div>
          <Button variant="outline" size="md" onClick={onCopyExample}>
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Example</span>
          </Button>
        </div>

        <pre className="p-4 bg-zinc-950 text-zinc-100 rounded-lg font-mono text-xs overflow-x-auto leading-relaxed border border-zinc-800">
          {exampleContent || '# No example content'}
        </pre>
      </Card>
    </div>
  );
}
