/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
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

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('editor');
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
  const [darkMode, setDarkMode] = useState<boolean>(false);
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
  const [exportFormat, setExportFormat] = useState<ExportFormat>('env');
  const [exportResult, setExportResult] = useState<{ filename: string; data: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => {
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

  useEffect(() => {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
  };

  const handleSelectProfile = (nextProfile: EnvProfile) => {
    if (!customFilePath && nextProfile === activeProfile) return;
    if (
      unsavedChanges &&
      !confirm(
        `You have unsaved changes in ${customFilePath ?? activeProfile}. Switch to ${nextProfile} anyway?`
      )
    ) {
      return;
    }
    setCustomFilePath(null);
    setActiveProfile(nextProfile);
  };

  const handleLoadCustomPath = async (filePath: string) => {
    if (
      unsavedChanges &&
      !confirm(
        `You have unsaved changes in ${customFilePath ?? activeProfile}. Open ${filePath} anyway?`
      )
    ) {
      return;
    }
    setCustomFilePath(filePath);
  };

  const handleResetToProfile = () => {
    if (
      unsavedChanges &&
      !confirm(`You have unsaved changes in ${customFilePath}. Return to ${activeProfile} anyway?`)
    ) {
      return;
    }
    setCustomFilePath(null);
  };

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

  const handleAddItem = (type: 'key-value' | 'comment' = 'key-value') => {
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
  };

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

  const handleSave = async () => {
    setSaving(true);
    try {
      const targetLabel = customFilePath ?? activeProfile;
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
        showToast('success', `${targetLabel} saved successfully (backup created)`);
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
  };

  const handleRestoreBackup = async (filename: string) => {
    const targetLabel = customFilePath ?? activeProfile;
    if (
      !confirm(
        `Restore backup ${filename} into ${targetLabel}? A snapshot of the current file will be saved first.`
      )
    ) {
      return;
    }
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
        showToast('success', `Restored ${filename} into ${targetLabel}`);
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

  const handleAddMissingFromExample = (missing: EnvItem[]) => {
    const cloned = missing.map((item, idx) => ({
      ...item,
      id: `sync_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
    }));
    setEnvItems((prev) => [...prev, ...cloned]);
    setUnsavedChanges(true);
    showToast('success', `Added ${cloned.length} missing variable(s) to ${activeProfile}`);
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

  const handleExport = async (format: ExportFormat) => {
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
  };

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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {statusMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/90 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeProfile={activeProfile}
        profiles={profiles}
        onSelectProfile={handleSelectProfile}
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        unsavedChanges={unsavedChanges}
        saving={saving}
        errorCount={errorCount}
        warningCount={warningCount}
        backupsCount={backups.length}
        onSave={handleSave}
        onOpenExport={() => handleExport('env')}
      />

      <PathBar
        resolvedFilePath={resolvedFilePath}
        customFilePath={customFilePath}
        recentPaths={recentPaths}
        onLoadCustomPath={handleLoadCustomPath}
        onResetToProfile={handleResetToProfile}
        onOpenImport={() => setShowImportModal(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col">
        {activeTab === 'editor' && (
          <EnvEditor
            activeProfile={activeProfile}
            envItems={envItems}
            loading={loading}
            issues={validationIssues}
            onItemChange={handleItemChange}
            onAddItem={handleAddItem}
            onDeleteItem={handleDeleteItem}
            onMoveItem={handleMoveItem}
          />
        )}

        {activeTab === 'example' && (
          <ExampleSyncView
            activeProfile={activeProfile}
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
            activeProfile={activeProfile}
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
            activeProfile={activeProfile}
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
      </main>

      <footer className="py-6 px-6 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
        envCraft Pro · Secure Environment Configuration Manager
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
        activeLabel={customFilePath ?? activeProfile}
        onClose={() => setShowImportModal(false)}
        onImport={handleImport}
      />
    </div>
  );
}
