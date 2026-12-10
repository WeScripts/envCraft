import React, { useEffect, useState } from 'react';
import { FolderOpen, RotateCcw, Upload } from 'lucide-react';

interface PathBarProps {
  resolvedFilePath: string;
  customFilePath: string | null;
  recentPaths: string[];
  onLoadCustomPath: (filePath: string) => void;
  onResetToProfile: () => void;
  onOpenImport: () => void;
}

export function PathBar({
  resolvedFilePath,
  customFilePath,
  recentPaths,
  onLoadCustomPath,
  onResetToProfile,
  onOpenImport,
}: PathBarProps) {
  const [inputPath, setInputPath] = useState(customFilePath ?? resolvedFilePath);

  useEffect(() => {
    setInputPath(customFilePath ?? resolvedFilePath);
  }, [customFilePath, resolvedFilePath]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputPath.trim();
    if (trimmed) {
      onLoadCustomPath(trimmed);
    }
  };

  return (
    <div className="bg-white/70 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1 flex items-center">
            <FolderOpen className="w-3.5 h-3.5 text-indigo-500 absolute left-3 pointer-events-none" />
            <input
              type="text"
              list="envcraft-recent-paths"
              value={inputPath}
              onChange={(e) => setInputPath(e.target.value)}
              placeholder="Enter .env file path (e.g. D:\repositories\my-app\.env)"
              className="w-full pl-8 pr-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 dark:text-slate-200"
            />
            {recentPaths.length > 0 && (
              <datalist id="envcraft-recent-paths">
                {recentPaths.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            )}
          </div>

          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold bg-slate-900 dark:bg-slate-700 text-white rounded-xl hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors whitespace-nowrap"
          >
            Open Path
          </button>

          {customFilePath && (
            <button
              type="button"
              onClick={onResetToProfile}
              className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1 whitespace-nowrap"
              title="Return to workspace profile"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={onOpenImport}
          className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:bg-indigo-100 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload / Import</span>
        </button>
      </div>
    </div>
  );
}
