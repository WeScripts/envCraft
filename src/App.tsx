/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  CheckCircle2,
  Code,
  Download,
  FileCode,
  History,
  Layers,
  Moon,
  Plus,
  Rows3,
  Save,
  Sliders,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import type {
  ActiveTab,
  AiAction,
  BackupItem,
  EnvItem,
  EnvProfile,
  ExportFormat,
  ProfileInfo,
} from './types/env';
import {
  ALLOWED_PROFILES,
  buildExampleTemplate,
  diffWithExample,
  mergeEnvItems,
  parseEnvContent,
  serializeEnvItems,
  stripMarkdownCodeFence,
  validateEnvItems,
} from './lib/envUtils';
import { Header } from './components/Header';
import { PathBar } from './components/PathBar';
import { EnvEditor } from './components/EnvEditor';
import { ExampleSyncView } from './components/ExampleSyncView';
import { BackupsView } from './components/BackupsView';
import { RawEditor } from './components/RawEditor';
import { AiAssistant } from './components/AiAssistant';
import { ExportModal } from './components/ExportModal';
import { ImportModal } from './components/ImportModal';
import {
  CommandPalette,
  ConfirmModal,
  ErrorBoundary,
  Modal,
  type CommandItem,
} from './components/ui';

const TAB_ROUTES: Record<ActiveTab, string> = {
  editor: '#/editor',
  example: '#/example',
  backups: '#/backups',
  raw: '#/raw',
  ai: '#/ai',
};

function parseHashTab(): ActiveTab {
  if (typeof window === 'undefined') return 'editor';
  const h = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (h === 'example' || h === 'backups' || h === 'raw' || h === 'ai' || h === 'editor') {
    return h;
  }
  return 'editor';
}

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'destructive' | 'primary';
  onConfirm: () => void;
}

export default function App() {
  const [activeTab, setActiveTabState] = useState<ActiveTab>(parseHashTab);
  const [activeProfile, setActiveProfile] = useState<EnvProfile>('.env');
  const [customFilePath, setCustomFilePath] = useState<string | null>(null);
  const [resolvedFilePath, setResolvedFilePath] = useState<string>('');
  const [recentPaths, setRecentPaths] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('envcraft.recentPaths');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [profiles, setProfiles] = useState<ProfileInfo[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('envcraft_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [compact, setCompact] = useState<boolean>(() => {
    try {
      return localStorage.getItem('envcraft_density_v1') === 'compact';
    } catch {
      return false;
    }
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [envItems, setEnvItems] = useState<EnvItem[]>([]);
  const [envContent, setEnvContent] = useState<string>('');
  const [exampleContent, setExampleContent] = useState<string>('');
  const [exampleItems, setExampleItems] = useState<EnvItem[]>([]);
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [unsavedChanges, setUnsavedChanges] = useState<boolean>(false);

  const [aiPrompt, setAiPrompt] = useState<string>(
    'Node.js Express backend with PostgreSQL, Redis cache, JWT authentication, and Stripe payments'
  );
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<string>('');

  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showPalette, setShowPalette] = useState<boolean>(false);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('env');
  const [exportResult, setExportResult] = useState<{ filename: string; data: string } | null>(null);

  const setActiveTab = useCallback((tab: ActiveTab) => {
    setActiveTabState(tab);
    const nextHash = TAB_ROUTES[tab];
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => setActiveTabState(parseHashTab());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  const fetchProfiles = useCallback(async () => {
    try {
      const res = await fetch('/api/env/profiles');
      const data = await res.json();
      if (data.success) {
        setProfiles(data.profiles || []);
      }
    } catch {
      // ignore background profile refresh errors
    }
  }, []);

  const fetchEnvData = useCallback(
    async (profile: EnvProfile, filePath: string | null = null) => {
      setLoading(true);
      try {
        const query = filePath
          ? `filePath=${encodeURIComponent(filePath)}`
          : `profile=${encodeURIComponent(profile)}`;
        const res = await fetch(`/api/env?${query}`);
        const data = await res.json();
        if (data.success) {
          setEnvContent(data.envContent);
          setEnvItems(data.envItems || []);
          setExampleContent(data.exampleContent);
          setExampleItems(data.exampleItems || []);
          setResolvedFilePath(data.filePath || '');
          setUnsavedChanges(false);
          if (filePath && data.filePath) {
            setRecentPaths((prev) => {
              const next = [data.filePath, ...prev.filter((p) => p !== data.filePath)].slice(0, 8);
              try {
                localStorage.setItem('envcraft.recentPaths', JSON.stringify(next));
              } catch {
                // ignore storage errors
              }
              return next;
            });
          }
          return true;
        } else {
          showToast('error', data.error || 'Failed to load environment file');
          return false;
        }
      } catch {
        showToast('error', 'Network error loading environment data');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  const fetchBackups = useCallback(async () => {
    try {
      const res = await fetch('/api/env/backups');
      const data = await res.json();
      if (data.success) {
        setBackups(data.backups || []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchEnvData(activeProfile, customFilePath);
    fetchProfiles();
    fetchBackups();
  }, [activeProfile, customFilePath, fetchEnvData, fetchProfiles, fetchBackups]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('envcraft_theme', next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleCompact = useCallback(() => {
    setCompact((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('envcraft_density_v1', next ? 'compact' : 'comfortable');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const activeLabel = customFilePath ?? activeProfile;

  const handleSelectProfile = useCallback(
    (nextProfile: EnvProfile) => {
      if (!customFilePath && nextProfile === activeProfile) return;
      if (unsavedChanges) {
        setPendingConfirm({
          title: 'Discard unsaved changes?',
          description: `You have unsaved changes in ${activeLabel}. Switch to ${nextProfile} anyway?`,
          confirmLabel: `Switch to ${nextProfile}`,
          variant: 'destructive',
          onConfirm: () => {
            setPendingConfirm(null);
            setCustomFilePath(null);
            setActiveProfile(nextProfile);
          },
        });
        return;
      }
      setCustomFilePath(null);
      setActiveProfile(nextProfile);
    },
    [customFilePath, activeProfile, unsavedChanges, activeLabel]
  );

  const handleLoadCustomPath = useCallback(
    (filePath: string) => {
      if (unsavedChanges) {
        setPendingConfirm({
          title: 'Discard unsaved changes?',
          description: `You have unsaved changes in ${activeLabel}. Open ${filePath} anyway?`,
          confirmLabel: 'Open Path',
          variant: 'destructive',
          onConfirm: () => {
            setPendingConfirm(null);
            setCustomFilePath(filePath);
          },
        });
        return;
      }
      setCustomFilePath(filePath);
    },
    [unsavedChanges, activeLabel]
  );

  const handleResetToProfile = useCallback(() => {
    if (unsavedChanges) {
      setPendingConfirm({
        title: 'Discard unsaved changes?',
        description: `You have unsaved changes in ${customFilePath}. Return to ${activeProfile} anyway?`,
        confirmLabel: 'Return to Workspace',
        variant: 'destructive',
        onConfirm: () => {
          setPendingConfirm(null);
          setCustomFilePath(null);
        },
      });
      return;
    }
    setCustomFilePath(null);
  }, [unsavedChanges, customFilePath, activeProfile]);

  const handleImport = (rawText: string, mode: 'merge' | 'replace', sourceName?: string) => {
    const incoming = parseEnvContent(rawText, `imp_${Date.now()}`);
    if (mode === 'replace') {
      setEnvItems(incoming);
    } else {
      setEnvItems((prev) => mergeEnvItems(prev, incoming));
    }
    setUnsavedChanges(true);
    setActiveTab('editor');
    showToast(
      'success',
      `${mode === 'merge' ? 'Merged' : 'Replaced with'} ${sourceName || 'imported variables'} (save to apply)`
    );
  };

  const handleItemChange = (id: string, field: 'key' | 'value' | 'comment', value: string) => {
    setEnvItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
    setUnsavedChanges(true);
  };

  const handleAddItem = useCallback((type: 'key-value' | 'comment' = 'key-value') => {
    const newItem: EnvItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      key: type === 'key-value' ? 'NEW_VARIABLE' : '',
      value: type === 'key-value' ? 'value' : '',
      comment: type === 'comment' ? '# New Section Comment' : '',
      isCommentLine: type === 'comment',
      isEmptyLine: false,
      rawLine: type === 'comment' ? '# New Section Comment' : 'NEW_VARIABLE=value',
    };
    setEnvItems((prev) => [...prev, newItem]);
    setUnsavedChanges(true);
  }, []);

  const handleDeleteItem = (id: string) => {
    setEnvItems((prev) => prev.filter((item) => item.id !== id));
    setUnsavedChanges(true);
  };

  const handleMoveItem = (actualIndex: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? actualIndex - 1 : actualIndex + 1;
    setEnvItems((prev) => {
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[actualIndex], copy[newIdx]] = [copy[newIdx], copy[actualIndex]];
      return copy;
    });
    setUnsavedChanges(true);
  };

  const handleSave = useCallback(async () => {
    if (!unsavedChanges || saving) return;
    setSaving(true);
    try {
      const res = await fetch('/api/env', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          customFilePath
            ? { filePath: customFilePath, items: envItems }
            : { profile: activeProfile, items: envItems }
        ),
      });
      const data = await res.json();
      if (data.success) {
        setEnvContent(data.envContent);
        setEnvItems(data.envItems);
        setUnsavedChanges(false);
        showToast('success', `${activeLabel} saved successfully (backup created)`);
        fetchBackups();
        fetchProfiles();
      } else {
        showToast('error', data.error || 'Failed to save');
      }
    } catch {
      showToast('error', 'Error saving environment file');
    } finally {
      setSaving(false);
    }
  }, [unsavedChanges, saving, customFilePath, envItems, activeProfile, activeLabel, showToast, fetchBackups, fetchProfiles]);

  const executeRestoreBackup = async (filename: string) => {
    try {
      const res = await fetch('/api/env/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          customFilePath
            ? { filename, filePath: customFilePath }
            : { filename, profile: activeProfile }
        ),
      });
      const data = await res.json();
      if (data.success) {
        setEnvContent(data.envContent);
        setEnvItems(data.envItems);
        setUnsavedChanges(false);
        showToast('success', `Restored ${filename} into ${activeLabel}`);
        fetchBackups();
        fetchProfiles();
        setActiveTab('editor');
      } else {
        showToast('error', data.error || 'Restore failed');
      }
    } catch {
      showToast('error', 'Failed to restore backup');
    }
  };

  const handleRestoreBackup = (filename: string) => {
    setPendingConfirm({
      title: 'Restore backup snapshot?',
      description: `Restore ${filename} into ${activeLabel}? A snapshot of the current file will be saved automatically before overwriting.`,
      confirmLabel: 'Restore Snapshot',
      variant: 'primary',
      onConfirm: () => {
        setPendingConfirm(null);
        void executeRestoreBackup(filename);
      },
    });
  };

  const handleAddMissingFromExample = (missing: EnvItem[]) => {
    const cloned = missing.map((item, idx) => ({
      ...item,
      id: `sync_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
    }));
    setEnvItems((prev) => [...prev, ...cloned]);
    setUnsavedChanges(true);
    showToast('success', `Added ${cloned.length} missing variable(s) to ${activeLabel}`);
    setActiveTab('editor');
  };

  const handleSyncEnvToExample = async () => {
    const content = buildExampleTemplate(envItems);
    try {
      const res = await fetch('/api/env/example', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (data.success) {
        setExampleContent(data.exampleContent);
        setExampleItems(data.exampleItems);
        showToast('success', 'Updated .env.example (secret values redacted)');
      } else {
        showToast('error', data.error || 'Failed to update .env.example');
      }
    } catch {
      showToast('error', 'Network error updating .env.example');
    }
  };

  const handleAiAction = async (action: AiAction) => {
    setAiLoading(true);
    setAiResult('');
    const currentSerialized = serializeEnvItems(envItems);
    try {
      const res = await fetch('/api/env/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          prompt: aiPrompt,
          currentEnv: currentSerialized || envContent,
          exampleEnv: exampleContent,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAiResult(data.result);
      } else {
        showToast('error', data.error || 'AI request failed');
        setAiResult(`Error: ${data.error}`);
      }
    } catch (err: any) {
      showToast('error', 'Network error calling AI service');
      setAiResult(`Error: ${err.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyAiGenerated = () => {
    if (!aiResult) return;
    const cleaned = stripMarkdownCodeFence(aiResult);
    const newItems = parseEnvContent(cleaned, `ai_${Date.now()}`);
    setEnvItems((prev) => [...prev, ...newItems]);
    setUnsavedChanges(true);
    showToast('success', 'Applied generated variables to editor!');
    setActiveTab('editor');
  };

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      setExportFormat(format);
      try {
        const res = await fetch('/api/env/export', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: envItems, format }),
        });
        const data = await res.json();
        if (data.success) {
          setExportResult({ filename: data.filename, data: data.data });
          setShowExportModal(true);
        } else {
          showToast('error', data.error || 'Export failed');
        }
      } catch {
        showToast('error', 'Failed to export');
      }
    },
    [envItems, showToast]
  );

  const downloadExportFile = () => {
    if (!exportResult) return;
    const blob = new Blob([exportResult.data], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportResult.filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', `Downloaded ${exportResult.filename}`);
  };

  // Global keyboard shortcuts (Ctrl/Cmd+K, Ctrl/Cmd+S, ?, 1-5)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowPalette((prev) => !prev);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((prev) => !prev);
      } else if (e.key === '1') {
        setActiveTab('editor');
      } else if (e.key === '2') {
        setActiveTab('example');
      } else if (e.key === '3') {
        setActiveTab('backups');
      } else if (e.key === '4') {
        setActiveTab('raw');
      } else if (e.key === '5') {
        setActiveTab('ai');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave, setActiveTab]);

  const commands = useMemo<CommandItem[]>(
    () => [
      {
        id: 'tab-editor',
        label: 'Go to Editor',
        group: 'Navigation',
        hint: '1',
        icon: <Sliders className="w-3.5 h-3.5" />,
        onRun: () => setActiveTab('editor'),
      },
      {
        id: 'tab-example',
        label: 'Go to .env.example Sync',
        group: 'Navigation',
        hint: '2',
        icon: <FileCode className="w-3.5 h-3.5" />,
        onRun: () => setActiveTab('example'),
      },
      {
        id: 'tab-backups',
        label: 'Go to History & Backups',
        group: 'Navigation',
        hint: '3',
        icon: <History className="w-3.5 h-3.5" />,
        onRun: () => setActiveTab('backups'),
      },
      {
        id: 'tab-raw',
        label: 'Go to Raw View',
        group: 'Navigation',
        hint: '4',
        icon: <Code className="w-3.5 h-3.5" />,
        onRun: () => setActiveTab('raw'),
      },
      {
        id: 'tab-ai',
        label: 'Go to AI Assistant',
        group: 'Navigation',
        hint: '5',
        icon: <Sparkles className="w-3.5 h-3.5" />,
        onRun: () => setActiveTab('ai'),
      },
      {
        id: 'act-add-var',
        label: 'Add Variable',
        group: 'Actions',
        icon: <Plus className="w-3.5 h-3.5" />,
        onRun: () => {
          setActiveTab('editor');
          handleAddItem('key-value');
        },
      },
      {
        id: 'act-save',
        label: `Save ${activeLabel}`,
        group: 'Actions',
        hint: 'Ctrl+S',
        icon: <Save className="w-3.5 h-3.5" />,
        onRun: () => void handleSave(),
      },
      {
        id: 'act-import',
        label: 'Upload / Import .env',
        group: 'Actions',
        icon: <Upload className="w-3.5 h-3.5" />,
        onRun: () => setShowImportModal(true),
      },
      {
        id: 'act-export',
        label: 'Export Configuration',
        group: 'Actions',
        icon: <Download className="w-3.5 h-3.5" />,
        onRun: () => void handleExport('env'),
      },
      {
        id: 'act-theme',
        label: darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        group: 'Appearance',
        icon: darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />,
        onRun: toggleDarkMode,
      },
      {
        id: 'act-density',
        label: compact ? 'Use Comfortable Row Density' : 'Use Compact Row Density',
        group: 'Appearance',
        icon: <Rows3 className="w-3.5 h-3.5" />,
        onRun: toggleCompact,
      },
      ...ALLOWED_PROFILES.map((p) => ({
        id: `profile-${p}`,
        label: `Switch Profile: ${p}`,
        group: 'Profiles',
        icon: <Layers className="w-3.5 h-3.5" />,
        onRun: () => handleSelectProfile(p),
      })),
    ],
    [
      setActiveTab,
      handleAddItem,
      activeLabel,
      handleSave,
      handleExport,
      darkMode,
      toggleDarkMode,
      compact,
      toggleCompact,
      handleSelectProfile,
    ]
  );

  const validationIssues = useMemo(() => validateEnvItems(envItems), [envItems]);
  const errorCount = useMemo(
    () => validationIssues.filter((i) => i.severity === 'error').length,
    [validationIssues]
  );
  const warningCount = useMemo(
    () => validationIssues.filter((i) => i.severity === 'warning').length,
    [validationIssues]
  );
  const exampleDiff = useMemo(
    () => diffWithExample(envItems, exampleItems),
    [envItems, exampleItems]
  );
  const variableCount = useMemo(
    () => envItems.filter((i) => !i.isEmptyLine && !i.isCommentLine && i.key.trim()).length,
    [envItems]
  );

  return (
    <ErrorBoundary scope="Application">
      <div className="min-h-screen flex flex-col">
        {statusMessage && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-xs font-medium shadow-lg ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/90 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          activeProfile={activeProfile}
          customFilePath={customFilePath}
          profiles={profiles}
          onSelectProfile={handleSelectProfile}
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          compact={compact}
          toggleCompact={toggleCompact}
          unsavedChanges={unsavedChanges}
          saving={saving}
          errorCount={errorCount}
          warningCount={warningCount}
          backupsCount={backups.length}
          onSave={handleSave}
          onOpenExport={() => handleExport('env')}
          onOpenPalette={() => setShowPalette(true)}
          onOpenShortcuts={() => setShowShortcuts(true)}
        />

        <PathBar
          resolvedFilePath={resolvedFilePath}
          customFilePath={customFilePath}
          recentPaths={recentPaths}
          onLoadCustomPath={handleLoadCustomPath}
          onResetToProfile={handleResetToProfile}
          onOpenImport={() => setShowImportModal(true)}
        />

        <main className="flex-1 w-full px-4 sm:px-6 py-5 flex flex-col min-w-0">
          <ErrorBoundary scope={activeTab} key={activeTab}>
            {activeTab === 'editor' && (
              <EnvEditor
                activeLabel={activeLabel}
                envItems={envItems}
                loading={loading}
                compact={compact}
                issues={validationIssues}
                onItemChange={handleItemChange}
                onAddItem={handleAddItem}
                onDeleteItem={handleDeleteItem}
                onMoveItem={handleMoveItem}
              />
            )}

            {activeTab === 'example' && (
              <ExampleSyncView
                activeLabel={activeLabel}
                exampleContent={exampleContent}
                diff={exampleDiff}
                onCopyExample={() => {
                  navigator.clipboard.writeText(exampleContent);
                  showToast('success', 'Copied .env.example to clipboard!');
                }}
                onAddMissingToEnv={handleAddMissingFromExample}
                onSyncEnvToExample={handleSyncEnvToExample}
              />
            )}

            {activeTab === 'backups' && (
              <BackupsView
                activeLabel={activeLabel}
                backups={backups}
                onCopyBackup={(content) => {
                  navigator.clipboard.writeText(content);
                  showToast('success', 'Copied backup content');
                }}
                onRestoreBackup={handleRestoreBackup}
              />
            )}

            {activeTab === 'raw' && (
              <RawEditor
                activeLabel={activeLabel}
                envItems={envItems}
                saving={saving}
                unsavedChanges={unsavedChanges}
                onReplaceItems={(items) => {
                  setEnvItems(items);
                  setUnsavedChanges(true);
                }}
                onCopyRaw={(text) => {
                  navigator.clipboard.writeText(text);
                  showToast('success', 'Copied raw env to clipboard!');
                }}
                onSave={handleSave}
              />
            )}

            {activeTab === 'ai' && (
              <AiAssistant
                aiPrompt={aiPrompt}
                setAiPrompt={setAiPrompt}
                aiLoading={aiLoading}
                aiResult={aiResult}
                onRunAi={handleAiAction}
                onCopyResult={() => {
                  navigator.clipboard.writeText(aiResult);
                  showToast('success', 'Copied AI output to clipboard');
                }}
                onApplyGenerated={handleApplyAiGenerated}
              />
            )}
          </ErrorBoundary>
        </main>

        {/* Extended Full-Width Bottom Navigation Footer */}
        <footer className="w-full px-4 sm:px-6 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">envCraft</span>
            <span>·</span>
            <span>{activeLabel}</span>
            <span>·</span>
            <span>{variableCount} vars</span>
          </div>

          <div className="flex items-center gap-3">
            {(['editor', 'example', 'backups', 'raw', 'ai'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100 ${
                  activeTab === tab ? 'font-semibold text-zinc-900 dark:text-zinc-100' : ''
                }`}
              >
                {tab === 'example' ? '.env.example' : tab === 'ai' ? 'AI' : tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <ArrowUp className="w-3 h-3" />
            <span>Top</span>
          </button>
        </footer>

        <ExportModal
          open={showExportModal}
          exportFormat={exportFormat}
          exportResult={exportResult}
          onClose={() => setShowExportModal(false)}
          onSelectFormat={handleExport}
          onCopy={() => {
            if (!exportResult) return;
            navigator.clipboard.writeText(exportResult.data);
            showToast('success', `Copied ${exportResult.filename} to clipboard!`);
          }}
          onDownload={downloadExportFile}
        />

        <ImportModal
          open={showImportModal}
          activeLabel={activeLabel}
          onClose={() => setShowImportModal(false)}
          onImport={handleImport}
        />

        <CommandPalette
          open={showPalette}
          commands={commands}
          onClose={() => setShowPalette(false)}
        />

        <Modal
          open={showShortcuts}
          onClose={() => setShowShortcuts(false)}
          title="Keyboard Shortcuts"
          size="sm"
        >
          <div className="space-y-2.5 text-xs">
            {[
              ['Ctrl / Cmd + K', 'Open Command Palette'],
              ['Ctrl / Cmd + S', 'Save active .env file'],
              ['1 – 5', 'Switch primary tabs'],
              ['?', 'Toggle this shortcuts dialog'],
              ['Esc', 'Close active modal or palette'],
            ].map(([key, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0"
              >
                <span className="text-zinc-600 dark:text-zinc-300">{desc}</span>
                <kbd className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </Modal>

        <ConfirmModal
          open={Boolean(pendingConfirm)}
          onClose={() => setPendingConfirm(null)}
          onConfirm={() => pendingConfirm?.onConfirm()}
          title={pendingConfirm?.title ?? ''}
          description={pendingConfirm?.description ?? ''}
          confirmLabel={pendingConfirm?.confirmLabel}
          variant={pendingConfirm?.variant}
        />
      </div>
    </ErrorBoundary>
  );
}
