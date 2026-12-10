import React from 'react';
import { Copy, Save } from 'lucide-react';
import type { EnvItem } from '../types/env';
import { parseEnvContent, serializeEnvItems } from '../lib/envUtils';
import { Button, Card } from './ui';

interface RawEditorProps {
  activeLabel: string;
  envItems: EnvItem[];
  saving: boolean;
  unsavedChanges: boolean;
  onReplaceItems: (items: EnvItem[]) => void;
  onCopyRaw: (text: string) => void;
  onSave: () => void;
}

export function RawEditor({
  activeLabel,
  envItems,
  saving,
  unsavedChanges,
  onReplaceItems,
  onCopyRaw,
  onSave,
}: RawEditorProps) {
  const serialized = serializeEnvItems(envItems);

  return (
    <Card className="p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Raw {activeLabel} File Content
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Direct view and editing of <span className="font-mono">{activeLabel}</span> plain text
            structure.
          </p>
        </div>
        <Button variant="outline" size="md" onClick={() => onCopyRaw(serialized)}>
          <Copy className="w-3.5 h-3.5" />
          <span>Copy Raw</span>
        </Button>
      </div>

      <textarea
        value={serialized}
        onChange={(e) => onReplaceItems(parseEnvContent(e.target.value, 'raw'))}
        rows={18}
        className="w-full p-4 font-mono text-xs bg-zinc-950 text-zinc-100 rounded-lg border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500/40 leading-relaxed"
      />
      <div className="flex justify-end">
        <Button
          variant="primary"
          size="md"
          onClick={onSave}
          loading={saving}
          disabled={!unsavedChanges}
        >
          {!saving && <Save className="w-3.5 h-3.5" />}
          <span>{saving ? 'Saving...' : 'Save Raw Changes'}</span>
        </Button>
      </div>
    </Card>
  );
}
