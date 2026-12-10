import React, { useRef, useState } from 'react';
import { FileUp, Layers, Replace } from 'lucide-react';
import { parseEnvContent } from '../lib/envUtils';
import { Button, Modal } from './ui';

interface ImportModalProps {
  open: boolean;
  activeLabel: string;
  onClose: () => void;
  onImport: (rawText: string, mode: 'merge' | 'replace', sourceName?: string) => void;
}

export function ImportModal({ open, activeLabel, onClose, onImport }: ImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsedCount = rawText.trim()
    ? parseEnvContent(rawText).filter((i) => !i.isEmptyLine && !i.isCommentLine && i.key).length
    : 0;

  const handleFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setRawText(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleSubmit = (mode: 'merge' | 'replace') => {
    if (!rawText.trim()) return;
    onImport(rawText, mode, fileName || undefined);
    setRawText('');
    setFileName('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Upload / Import into ${activeLabel}`} size="lg">
      <div className="flex flex-col gap-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
            dragging
              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-800/60'
              : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 bg-zinc-50 dark:bg-zinc-950/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".env,.env.*,text/plain"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <FileUp className="w-6 h-6 mx-auto text-zinc-500 mb-2" />
          <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            {fileName ? `Loaded: ${fileName}` : 'Click to choose a .env file or drag & drop here'}
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">
            Reads locally in your browser — nothing is uploaded externally.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Or paste .env content
            </label>
            <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
              {parsedCount} variable{parsedCount === 1 ? '' : 's'} detected
            </span>
          </div>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={8}
            placeholder={'PORT=4000\nDATABASE_URL="postgres://..."'}
            className="w-full p-3 font-mono text-xs bg-zinc-950 text-zinc-100 rounded-lg border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <Button variant="outline" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="md"
            disabled={!rawText.trim()}
            onClick={() => handleSubmit('replace')}
          >
            <Replace className="w-3.5 h-3.5" />
            <span>Replace All</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={!rawText.trim()}
            onClick={() => handleSubmit('merge')}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Merge Variables</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
