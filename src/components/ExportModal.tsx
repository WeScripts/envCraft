import React from 'react';
import { Copy, Download } from 'lucide-react';
import type { ExportFormat } from '../types/env';

interface ExportModalProps {
  open: boolean;
  exportFormat: ExportFormat;
  exportResult: { filename: string; data: string } | null;
  onClose: () => void;
  onSelectFormat: (format: ExportFormat) => void;
  onCopy: () => void;
  onDownload: () => void;
}

const FORMATS: Array<{ id: ExportFormat; label: string }> = [
  { id: 'env', label: '.env' },
  { id: 'json', label: 'JSON' },
  { id: 'yaml', label: 'YAML' },
  { id: 'docker', label: 'Docker' },
  { id: 'shell', label: 'Shell Script' },
];

export function ExportModal({
  open,
  exportFormat,
  exportResult,
  onClose,
  onSelectFormat,
  onCopy,
  onDownload,
}: ExportModalProps) {
  if (!open || !exportResult) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-6 shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Download className="w-5 h-5 text-indigo-500" />
            <span>Export Environment Configuration</span>
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Close export modal"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              onClick={() => onSelectFormat(f.id)}
              className={`px-3 py-1.5 text-xs rounded-lg font-medium ${
                exportFormat === f.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <pre className="p-4 bg-slate-900 text-indigo-200 rounded-xl font-mono text-xs max-h-80 overflow-y-auto border border-slate-800 leading-relaxed">
          {exportResult.data}
        </pre>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onCopy}
            className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy to Clipboard</span>
          </button>
          <button
            onClick={onDownload}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download File</span>
          </button>
        </div>
      </div>
    </div>
  );
}
