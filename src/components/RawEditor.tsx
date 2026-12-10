import React from 'react';
import { Copy } from 'lucide-react';
import type { EnvItem, EnvProfile } from '../types/env';
import { parseEnvContent, serializeEnvItems } from '../lib/envUtils';

interface RawEditorProps {
  activeProfile: EnvProfile;
  envItems: EnvItem[];
  saving: boolean;
  unsavedChanges: boolean;
  onReplaceItems: (items: EnvItem[]) => void;
  onCopyRaw: (text: string) => void;
  onSave: () => void;
}

export function RawEditor({
  activeProfile,
  envItems,
  saving,
  unsavedChanges,
  onReplaceItems,
  onCopyRaw,
  onSave,
}: RawEditorProps) {
  const serialized = serializeEnvItems(envItems);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Raw {activeProfile} File Content
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Direct view and editing of <span className="font-mono">{activeProfile}</span> plain
            text structure.
          </p>
        </div>
        <button
          onClick={() => onCopyRaw(serialized)}
          className="px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 flex items-center gap-1.5"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>Copy Raw</span>
        </button>
      </div>

      <textarea
        value={serialized}
        onChange={(e) => onReplaceItems(parseEnvContent(e.target.value, 'raw'))}
        rows={16}
        className="w-full p-4 font-mono text-xs bg-slate-900 text-indigo-300 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
      />
      <div className="flex justify-end">
        <button
          onClick={onSave}
          disabled={saving || !unsavedChanges}
          className={`px-4 py-2 text-xs font-semibold rounded-xl shadow-md transition-all ${
            unsavedChanges && !saving
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
          }`}
        >
          {saving ? 'Saving...' : 'Save Raw Changes'}
        </button>
      </div>
    </div>
  );
}
