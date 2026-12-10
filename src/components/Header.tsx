import React from 'react';
import {
  AlertTriangle,
  Code,
  Download,
  FileCode,
  History,
  Layers,
  Moon,
  RefreshCw,
  Save,
  Sliders,
  Sparkles,
  Sun,
  Terminal,
} from 'lucide-react';
import type { ActiveTab, EnvProfile, ProfileInfo } from '../types/env';
import { ALLOWED_PROFILES } from '../lib/envUtils';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  activeProfile: EnvProfile;
  profiles: ProfileInfo[];
  onSelectProfile: (profile: EnvProfile) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  unsavedChanges: boolean;
  saving: boolean;
  errorCount: number;
  warningCount: number;
  backupsCount: number;
  onSave: () => void;
  onOpenExport: () => void;
}

export function Header({
  activeTab,
  setActiveTab,
  activeProfile,
  profiles,
  onSelectProfile,
  darkMode,
  toggleDarkMode,
  unsavedChanges,
  saving,
  errorCount,
  warningCount,
  backupsCount,
  onSave,
  onOpenExport,
}: HeaderProps) {
  const navItems: Array<{
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: React.ReactNode;
  }> = [
    {
      id: 'editor',
      label: 'Editor',
      mobileLabel: 'Editor',
      icon: <Sliders className="w-4 h-4 text-indigo-500" />,
      badge: unsavedChanges ? (
        <span className="w-2 h-2 rounded-full bg-amber-500" title="Unsaved changes" />
      ) : null,
    },
    {
      id: 'example',
      label: '.env.example',
      mobileLabel: '.env.example',
      icon: <FileCode className="w-4 h-4 text-emerald-500" />,
    },
    {
      id: 'backups',
      label: 'History & Backups',
      mobileLabel: 'History',
      icon: <History className="w-4 h-4 text-violet-500" />,
      badge:
        backupsCount > 0 ? (
          <span className="text-xs px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
            {backupsCount}
          </span>
        ) : null,
    },
    {
      id: 'raw',
      label: 'Raw View',
      mobileLabel: 'Raw',
      icon: <Code className="w-4 h-4 text-amber-500" />,
    },
    {
      id: 'ai',
      label: 'AI Assistant',
      mobileLabel: 'AI Assistant',
      icon: <Sparkles className="w-4 h-4 text-pink-500" />,
    },
  ];

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-30">
        {/* Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              envCraft{' '}
              <span className="hidden sm:inline-block text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                Pro .env Editor
              </span>
            </h1>
          </div>
        </div>

        {/* Navigation */}
        <nav className="hidden xl:flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge}
            </button>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Profile Selector */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
            <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <select
              aria-label="Environment Profile"
              value={activeProfile}
              onChange={(e) => onSelectProfile(e.target.value as EnvProfile)}
              className="text-xs font-mono font-semibold bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              {ALLOWED_PROFILES.map((name) => {
                const info = profiles.find((p) => p.name === name);
                const suffix = info?.exists ? ` (${info.variableCount})` : ' (new)';
                return (
                  <option key={name} value={name} className="bg-white dark:bg-slate-900">
                    {name}
                    {suffix}
                  </option>
                );
              })}
            </select>
          </div>

          {(errorCount > 0 || warningCount > 0) && (
            <button
              onClick={() => setActiveTab('editor')}
              title={`${errorCount} error(s), ${warningCount} warning(s)`}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border ${
                errorCount > 0
                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                  : 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{errorCount + warningCount}</span>
            </button>
          )}

          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Toggle theme"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          <button
            onClick={onOpenExport}
            className="px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            onClick={onSave}
            disabled={saving || !unsavedChanges}
            className={`px-4 py-2 text-xs font-semibold rounded-xl shadow-md transition-all flex items-center gap-2 whitespace-nowrap ${
              unsavedChanges
                ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-500/25'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
            }`}
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : unsavedChanges ? `Save ${activeProfile}` : 'Saved'}</span>
          </button>
        </div>
      </header>

      {/* Compact Nav Subbar */}
      <div className="flex xl:hidden overflow-x-auto gap-2 px-6 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-medium">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
              activeTab === item.id
                ? item.id === 'ai'
                  ? 'bg-pink-600 text-white'
                  : 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {item.mobileLabel}
          </button>
        ))}
      </div>
    </>
  );
}
