import React from 'react';
import { Copy, History, Upload } from 'lucide-react';
import type { BackupItem } from '../types/env';
import { Button, Card } from './ui';

interface BackupsViewProps {
  activeLabel: string;
  backups: BackupItem[];
  onCopyBackup: (content: string) => void;
  onRestoreBackup: (filename: string) => void;
}

export function BackupsView({
  activeLabel,
  backups,
  onCopyBackup,
  onRestoreBackup,
}: BackupsViewProps) {
  return (
    <Card className="p-5 flex flex-col gap-5">
      <div>
        <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
          Snapshot History &amp; Backups
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Every time you save or restore a profile, an immutable backup snapshot is created
          automatically. Restoring applies the snapshot to{' '}
          <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
            {activeLabel}
          </span>
          .
        </p>
      </div>

      {backups.length === 0 ? (
        <div className="py-12 text-center text-zinc-400">
          <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">
            No backups created yet. Save changes in the editor to generate a snapshot.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
          {backups.map((bak) => (
            <div
              key={bak.filename}
              className="p-3.5 flex items-center justify-between gap-3 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center justify-center font-mono text-[11px] font-bold shrink-0">
                  BAK
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {bak.filename}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                    {new Date(bak.createdAt).toLocaleString()} · {(bak.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => onCopyBackup(bak.content)}>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => onRestoreBackup(bak.filename)}>
                  <Upload className="w-3 h-3" />
                  <span>Restore</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
