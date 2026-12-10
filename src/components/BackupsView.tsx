import React from 'react';
import { Copy, History, Upload } from 'lucide-react';
import type { BackupItem, EnvProfile } from '../types/env';

interface BackupsViewProps {
  activeProfile: EnvProfile;
  backups: BackupItem[];
  onCopyBackup: (content: string) => void;
  onRestoreBackup: (filename: string) => void;
}

export function BackupsView({
  activeProfile,
  backups,
  onCopyBackup,
  onRestoreBackup,
}: BackupsViewProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col gap-6">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Snapshot History & Backups
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Every time you save or restore a profile, an immutable backup snapshot is created
          automatically. Restoring applies the snapshot to{' '}
          <span className="font-mono font-semibold">{activeProfile}</span>.
        </p>
      </div>

      {backups.length === 0 ? (
        <div className="py-12 text-center text-slate-400">
          <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">
            No backups created yet. Save changes in the editor to generate a snapshot.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {backups.map((bak) => (
            <div
              key={bak.filename}
              className="p-4 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center font-mono text-xs font-bold">
                  BAK
                </div>
                <div>
                  <p className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {bak.filename}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(bak.createdAt).toLocaleString()} · {(bak.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onCopyBackup(bak.content)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </button>

                <button
                  onClick={() => onRestoreBackup(bak.filename)}
                  className="px-3 py-1.5 text-xs font-semibold bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-800 rounded-lg hover:bg-violet-100 transition-colors flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>Restore</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
