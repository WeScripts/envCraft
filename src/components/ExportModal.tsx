import React from 'react';
import { Copy, Download } from 'lucide-react';
import type { ExportFormat } from '../types/env';
import { Button, Modal } from './ui';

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
  return (
    <Modal open={open && Boolean(exportResult)} onClose={onClose} title="Export Environment Configuration" size="lg">
      {exportResult && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {FORMATS.map((f) => (
              <Button
                key={f.id}
                variant={exportFormat === f.id ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => onSelectFormat(f.id)}
              >
                {f.label}
              </Button>
            ))}
          </div>

          <pre className="p-4 bg-zinc-950 text-zinc-100 rounded-lg font-mono text-xs max-h-80 overflow-y-auto border border-zinc-800 leading-relaxed">
            {exportResult.data}
          </pre>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <Button variant="outline" size="md" onClick={onCopy}>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy to Clipboard</span>
            </Button>
            <Button variant="primary" size="md" onClick={onDownload}>
              <Download className="w-3.5 h-3.5" />
              <span>Download {exportResult.filename}</span>
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
