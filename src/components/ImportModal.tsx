import React, { useRef, useState } from 'react';
import { FileUp, Layers, Replace, Upload } from 'lucide-react';
import { parseEnvContent } from '../lib/envUtils';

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

  if (!open) return null;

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
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-6 shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Upload className="w-5 h-5 text-indigo-500" />
            <span>Upload / Import .env into {activeLabel}</span>
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Close import modal"
          >
            ✕
          </button>
        </div>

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
              ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30'
              : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-800/30'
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
          <FileUp className="w-7 h-7 mx-auto text-indigo-500 mb-2" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {fileName ? `Loaded: ${fileName}` : 'Click to choose a .env file or drag & drop here'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Reads locally in your browser — nothing is uploaded externally.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Or paste .env content
            </label>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {parsedCount} variable{parsedCount === 1 ? '' : 's'} detected
            </span>
          </div>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={8}
            placeholder={'PORT=4000\nDATABASE_URL="postgres://..."'}
            className="w-full p-3 font-mono text-xs bg-slate-900 text-indigo-200 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={() => handleSubmit('replace')}
            disabled={!rawText.trim()}
            className="px-4 py-2 text-xs font-semibold border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 rounded-xl hover:bg-rose-100 disabled:opacity-40 flex items-center gap-1.5"
          >
            <Replace className="w-3.5 h-3.5" />
            <span>Replace All</span>
          </button>
          <button
            onClick={() => handleSubmit('merge')}
            disabled={!rawText.trim()}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md disabled:opacity-40 flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Merge Variables</span>
          </button>
        </div>
      </div>
    </div>
  );
}
