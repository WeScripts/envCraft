import React, { useEffect, useState } from 'react';
import { FolderOpen, RotateCcw, Upload } from 'lucide-react';
import { Button } from './ui';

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
    <div className="w-full bg-zinc-50/80 dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-6 py-2">
      <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2 min-w-0">
          <div className="relative flex-1 flex items-center min-w-0">
            <FolderOpen className="w-3.5 h-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              list="envcraft-recent-paths"
              value={inputPath}
              onChange={(e) => setInputPath(e.target.value)}
              placeholder="Enter .env file path (e.g. D:\repositories\my-app\.env)"
              aria-label="Target .env file path"
              className="w-full h-8 pl-8 pr-3 text-xs font-mono bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/20 dark:focus:ring-zinc-100/25 text-zinc-800 dark:text-zinc-200"
            />
            {recentPaths.length > 0 && (
              <datalist id="envcraft-recent-paths">
                {recentPaths.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            )}
          </div>

          <Button type="submit" variant="secondary" size="md">
            Open Path
          </Button>

          {customFilePath && (
            <Button
              variant="outline"
              size="md"
              onClick={onResetToProfile}
              title="Return to workspace profile"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </Button>
          )}
        </form>

        <Button variant="outline" size="md" onClick={onOpenImport}>
          <Upload className="w-3.5 h-3.5" />
          <span>Upload / Import</span>
        </Button>
      </div>
    </div>
  );
}
