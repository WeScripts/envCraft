import React from 'react';
import {
  AlertTriangle,
  Code,
  Command,
  Download,
  FileCode,
  HelpCircle,
  History,
  Layers,
  Moon,
  Rows3,
  Save,
  Sliders,
  Sparkles,
  Sun,
  Terminal,
} from 'lucide-react';
import type { ActiveTab, EnvProfile, ProfileInfo } from '../types/env';
import { ALLOWED_PROFILES } from '../lib/envUtils';
import { Badge, Button } from './ui';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  activeProfile: EnvProfile;
  customFilePath: string | null;
  profiles: ProfileInfo[];
  onSelectProfile: (profile: EnvProfile) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  compact: boolean;
  toggleCompact: () => void;
  unsavedChanges: boolean;
  saving: boolean;
  errorCount: number;
  warningCount: number;
  backupsCount: number;
  onSave: () => void;
  onOpenExport: () => void;
  onOpenPalette: () => void;
  onOpenShortcuts: () => void;
}

export function Header({
  activeTab,
  setActiveTab,
  activeProfile,
  customFilePath,
  profiles,
  onSelectProfile,
  darkMode,
  toggleDarkMode,
  compact,
  toggleCompact,
  unsavedChanges,
  saving,
  errorCount,
  warningCount,
  backupsCount,
  onSave,
  onOpenExport,
  onOpenPalette,
  onOpenShortcuts,
}: HeaderProps) {
  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: React.ReactNode;
  }> = [
    {
      id: 'editor',
      label: 'Editor',
      icon: <Sliders className="w-3.5 h-3.5" />,
      badge: unsavedChanges ? (
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" title="Unsaved changes" />
      ) : null,
    },
    {
      id: 'example',
      label: '.env.example',
      icon: <FileCode className="w-3.5 h-3.5" />,
    },
    {
      id: 'backups',
      label: 'History',
      icon: <History className="w-3.5 h-3.5" />,
      badge:
        backupsCount > 0 ? (
          <span className="text-[11px] font-mono tabular-nums px-1.5 py-0.2 rounded bg-zinc-200/80 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200">
            {backupsCount}
          </span>
        ) : null,
    },
    {
      id: 'raw',
      label: 'Raw',
      icon: <Code className="w-3.5 h-3.5" />,
    },
    {
      id: 'ai',
      label: 'AI Assistant',
      icon: <Sparkles className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <header className="w-full sticky top-0 z-30 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xs border-b border-zinc-200 dark:border-zinc-800">
      <div className="w-full px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Brand Wordmark + Motto */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center">
            <Terminal className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              envCraft
            </h1>
            <span className="hidden md:inline text-xs text-zinc-500 dark:text-zinc-400">
              Pro .env Editor
            </span>
          </div>
        </div>

        {/* Center: Navigation Tabs */}
        <nav
          aria-label="Primary navigation"
          className="order-3 xl:order-2 w-full xl:w-auto overflow-x-auto flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200/80 dark:border-zinc-800 text-xs font-medium"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge}
              </button>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="order-2 xl:order-3 flex items-center gap-2 shrink-0">
          {/* Profile Selector */}
          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
            <Layers className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <select
              aria-label="Environment Profile"
              value={customFilePath ? '' : activeProfile}
              onChange={(e) => {
                if (e.target.value) onSelectProfile(e.target.value as EnvProfile);
              }}
              className="text-xs font-mono font-medium bg-transparent text-zinc-800 dark:text-zinc-200 focus:outline-none cursor-pointer"
            >
              {customFilePath && (
                <option value="" className="bg-white dark:bg-zinc-900">
                  custom path
                </option>
              )}
              {ALLOWED_PROFILES.map((name) => {
                const info = profiles.find((p) => p.name === name);
                const suffix = info?.exists ? ` (${info.variableCount})` : ' (new)';
                return (
                  <option key={name} value={name} className="bg-white dark:bg-zinc-900">
                    {name}
                    {suffix}
                  </option>
                );
              })}
            </select>
          </div>

          {(errorCount > 0 || warningCount > 0) && (
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              title={`${errorCount} error(s), ${warningCount} warning(s)`}
              className="hidden sm:inline-flex cursor-pointer"
            >
              <Badge tone={errorCount > 0 ? 'error' : 'working'}>
                <AlertTriangle className="w-3 h-3" />
                <span>{errorCount + warningCount}</span>
              </Badge>
            </button>
          )}

          <Button
            variant="outline"
            size="icon"
            onClick={toggleCompact}
            title={compact ? 'Switch to comfortable density' : 'Switch to compact density'}
            aria-label="Toggle row density"
            className="hidden sm:inline-flex"
          >
            <Rows3 className={`w-3.5 h-3.5 ${compact ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400'}`} />
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={toggleDarkMode}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={onOpenShortcuts}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="hidden md:inline-flex"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="outline"
            size="md"
            onClick={onOpenPalette}
            title="Command Palette (Ctrl/Cmd+K)"
            className="hidden md:inline-flex font-mono"
          >
            <Command className="w-3 h-3" />
            <span>K</span>
          </Button>

          <Button variant="outline" size="md" onClick={onOpenExport} className="hidden sm:inline-flex">
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={onSave}
            loading={saving}
            disabled={!unsavedChanges}
          >
            {!saving && <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : unsavedChanges ? 'Save' : 'Saved'}</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
