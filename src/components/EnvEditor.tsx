import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FileText,
  Key,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { EnvItem, EnvProfile, ValidationIssue } from '../types/env';
import { isSecretKey } from '../lib/envUtils';

interface EnvEditorProps {
  activeProfile: EnvProfile;
  envItems: EnvItem[];
  loading: boolean;
  issues: ValidationIssue[];
  onItemChange: (id: string, field: 'key' | 'value' | 'comment', value: string) => void;
  onAddItem: (type: 'key-value' | 'comment') => void;
  onDeleteItem: (id: string) => void;
  onMoveItem: (actualIndex: number, direction: 'up' | 'down') => void;
}

export function EnvEditor({
  activeProfile,
  envItems,
  loading,
  issues,
  onItemChange,
  onAddItem,
  onDeleteItem,
  onMoveItem,
}: EnvEditorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [maskedSecrets, setMaskedSecrets] = useState<Record<string, boolean>>({});

  const issuesByItemId = useMemo(() => {
    const map = new Map<string, ValidationIssue[]>();
    for (const issue of issues) {
      const list = map.get(issue.itemId) ?? [];
      list.push(issue);
      map.set(issue.itemId, list);
    }
    return map;
  }, [issues]);

  const indexedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return envItems
      .map((item, actualIndex) => ({ item, actualIndex }))
      .filter(({ item }) => {
        if (issuesOnly && !issuesByItemId.has(item.id)) {
          return false;
        }
        if (!q) return true;
        return (
          item.key.toLowerCase().includes(q) ||
          item.value.toLowerCase().includes(q) ||
          item.comment.toLowerCase().includes(q)
        );
      });
  }, [envItems, searchQuery, issuesOnly, issuesByItemId]);

  const variableCount = indexedItems.filter(
    ({ item }) => !item.isEmptyLine && !item.isCommentLine
  ).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={`Search ${activeProfile} keys, values, or comments...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {variableCount} variables ({envItems.length} lines)
          </span>

          {issues.length > 0 && (
            <button
              onClick={() => setIssuesOnly(!issuesOnly)}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors flex items-center gap-1.5 ${
                issuesOnly
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                {issues.length} {issues.length === 1 ? 'Issue' : 'Issues'}
              </span>
            </button>
          )}

          <button
            onClick={() => onAddItem('key-value')}
            className="px-3.5 py-2 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:bg-indigo-100 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Variable</span>
          </button>

          <button
            onClick={() => onAddItem('comment')}
            className="px-3.5 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-200 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Add Comment</span>
          </button>
        </div>
      </div>

      {/* Editor Table */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm">Loading {activeProfile}...</p>
        </div>
      ) : indexedItems.length === 0 ? (
        <div className="py-20 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">
          <AlertCircle className="w-10 h-10 mx-auto text-slate-400 mb-3" />
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">No variables found</h3>
          <p className="text-xs text-slate-500 mt-1">
            {issuesOnly
              ? 'No validation issues match your filter.'
              : 'Try adjusting your search query or add a new variable.'}
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="grid grid-cols-12 gap-3 px-6 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <div className="col-span-4 sm:col-span-3">KEY</div>
            <div className="col-span-6 sm:col-span-7">VALUE & COMMENT</div>
            <div className="col-span-2 sm:col-span-2 text-right">ACTIONS</div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {indexedItems.map(({ item, actualIndex }) => {
              if (item.isEmptyLine) {
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-3 px-6 py-2 items-center bg-slate-50/50 dark:bg-slate-900/50 group"
                  >
                    <div className="col-span-11 text-xs text-slate-400 italic">Empty line</div>
                    <div className="col-span-1 text-right">
                      <button
                        onClick={() => onDeleteItem(item.id)}
                        className="text-slate-400 hover:text-rose-500 transition-colors"
                        title="Delete empty line"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              if (item.isCommentLine) {
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-3 px-6 py-2.5 items-center bg-emerald-50/30 dark:bg-emerald-950/20 group"
                  >
                    <div className="col-span-10 sm:col-span-11">
                      <input
                        type="text"
                        value={item.comment}
                        onChange={(e) => onItemChange(item.id, 'comment', e.target.value)}
                        placeholder="# comment"
                        className="w-full text-xs font-mono text-emerald-700 dark:text-emerald-400 bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded px-1"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1 text-right flex items-center justify-end gap-1">
                      <button
                        onClick={() => onDeleteItem(item.id)}
                        className="text-slate-400 hover:text-rose-500 transition-colors"
                        title="Delete comment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              const isSecret = isSecretKey(item.key);
              const isMasked = maskedSecrets[item.id] ?? isSecret;
              const itemIssues = issuesByItemId.get(item.id) ?? [];
              const hasError = itemIssues.some((i) => i.severity === 'error');

              return (
                <div
                  key={item.id}
                  className={`px-6 py-3 transition-colors group ${
                    hasError
                      ? 'bg-rose-50/40 dark:bg-rose-950/10'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <div className="grid grid-cols-12 gap-3 items-center">
                    {/* Key */}
                    <div className="col-span-4 sm:col-span-3 flex items-center gap-2">
                      {isSecret && (
                        <span title="Sensitive secret variable">
                          <Key className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        </span>
                      )}
                      <input
                        type="text"
                        value={item.key}
                        onChange={(e) => onItemChange(item.id, 'key', e.target.value.toUpperCase())}
                        placeholder="VARIABLE_NAME"
                        className={`w-full text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 ${
                          hasError
                            ? 'border-rose-400 dark:border-rose-700 focus:ring-rose-500'
                            : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                        }`}
                      />
                    </div>

                    {/* Value & Comment */}
                    <div className="col-span-6 sm:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type={isMasked ? 'password' : 'text'}
                          value={item.value}
                          onChange={(e) => onItemChange(item.id, 'value', e.target.value)}
                          placeholder="value"
                          className="w-full text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 pr-8 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        {isSecret && (
                          <button
                            type="button"
                            onClick={() =>
                              setMaskedSecrets({ ...maskedSecrets, [item.id]: !isMasked })
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            title={isMasked ? 'Show value' : 'Hide value'}
                          >
                            {isMasked ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        value={item.comment}
                        onChange={(e) => onItemChange(item.id, 'comment', e.target.value)}
                        placeholder="# optional comment"
                        className="sm:w-48 text-xs font-mono text-emerald-600 dark:text-emerald-400 bg-slate-50/50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-400/60"
                      />
                    </div>

                    {/* Actions */}
                    <div className="col-span-2 sm:col-span-2 flex items-center justify-end gap-1">
                      <button
                        onClick={() => onMoveItem(actualIndex, 'up')}
                        disabled={actualIndex === 0}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onMoveItem(actualIndex, 'down')}
                        disabled={actualIndex === envItems.length - 1}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete variable"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {itemIssues.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {itemIssues.map((issue, i) => (
                        <span
                          key={i}
                          className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium ${
                            issue.severity === 'error'
                              ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>{issue.message}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
