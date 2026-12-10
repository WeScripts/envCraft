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
import type { EnvItem, ValidationIssue } from '../types/env';
import { isSecretKey } from '../lib/envUtils';
import { Badge, Button, Card } from './ui';

interface EnvEditorProps {
  activeLabel: string;
  envItems: EnvItem[];
  loading: boolean;
  compact: boolean;
  issues: ValidationIssue[];
  onItemChange: (id: string, field: 'key' | 'value' | 'comment', value: string) => void;
  onAddItem: (type: 'key-value' | 'comment') => void;
  onDeleteItem: (id: string) => void;
  onMoveItem: (actualIndex: number, direction: 'up' | 'down') => void;
}

export function EnvEditor({
  activeLabel,
  envItems,
  loading,
  compact,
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

  const rowPad = compact ? 'px-4 py-1.5' : 'px-5 py-2.5';

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <Card className="p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
          <input
            type="text"
            placeholder={`Search ${activeLabel} keys, values, or comments...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/20 dark:focus:ring-zinc-100/25"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums mr-1">
            {variableCount} variables ({envItems.length} lines)
          </span>

          {issues.length > 0 && (
            <Button
              variant={issuesOnly ? 'destructive' : 'outline'}
              size="md"
              onClick={() => setIssuesOnly(!issuesOnly)}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                {issues.length} {issues.length === 1 ? 'Issue' : 'Issues'}
              </span>
            </Button>
          )}

          <Button variant="primary" size="md" onClick={() => onAddItem('key-value')}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add Variable</span>
          </Button>

          <Button variant="outline" size="md" onClick={() => onAddItem('comment')}>
            <FileText className="w-3.5 h-3.5" />
            <span>Add Comment</span>
          </Button>
        </div>
      </Card>

      {/* Editor Table */}
      {loading ? (
        <Card className="py-16 text-center text-zinc-400 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-zinc-500" />
          <p className="text-xs font-mono">Loading {activeLabel}...</p>
        </Card>
      ) : indexedItems.length === 0 ? (
        <Card className="py-16 text-center p-8">
          <AlertCircle className="w-8 h-8 mx-auto text-zinc-400 mb-2.5" />
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            No variables found
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            {issuesOnly
              ? 'No validation issues match your filter.'
              : 'Try adjusting your search query or add a new variable.'}
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-12 gap-3 px-5 py-2.5 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <div className="col-span-4 sm:col-span-3">Key</div>
            <div className="col-span-6 sm:col-span-7">Value &amp; Comment</div>
            <div className="col-span-2 sm:col-span-2 text-right">Actions</div>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {indexedItems.map(({ item, actualIndex }) => {
              if (item.isEmptyLine) {
                return (
                  <div
                    key={item.id}
                    className={`grid grid-cols-12 gap-3 ${rowPad} items-center bg-zinc-50/40 dark:bg-zinc-900/30`}
                  >
                    <div className="col-span-11 text-[11px] font-mono text-zinc-400 italic">
                      Empty line
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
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
                    className={`grid grid-cols-12 gap-3 ${rowPad} items-center bg-emerald-50/35 dark:bg-emerald-950/15`}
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
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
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
                  className={`${rowPad} transition-colors ${
                    hasError
                      ? 'bg-red-50/40 dark:bg-red-950/10'
                      : 'hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30'
                  }`}
                >
                  <div className="grid grid-cols-12 gap-3 items-center">
                    {/* Key */}
                    <div className="col-span-4 sm:col-span-3 flex items-center gap-2 min-w-0">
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
                        className={`w-full h-8 text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 bg-zinc-50 dark:bg-zinc-950 border rounded-lg px-2.5 focus:outline-none focus:ring-2 ${
                          hasError
                            ? 'border-red-400 dark:border-red-700 focus:ring-red-500/30'
                            : 'border-zinc-200 dark:border-zinc-800 focus:ring-zinc-900/20 dark:focus:ring-zinc-100/25'
                        }`}
                      />
                    </div>

                    {/* Value & Comment */}
                    <div className="col-span-6 sm:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
                      <div className="relative flex-1 min-w-0">
                        <input
                          type={isMasked ? 'password' : 'text'}
                          value={item.value}
                          onChange={(e) => onItemChange(item.id, 'value', e.target.value)}
                          placeholder="value"
                          className="w-full h-8 text-xs font-mono text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 pr-8 focus:outline-none focus:ring-2 focus:ring-zinc-900/20 dark:focus:ring-zinc-100/25"
                        />
                        {isSecret && (
                          <button
                            type="button"
                            onClick={() =>
                              setMaskedSecrets({ ...maskedSecrets, [item.id]: !isMasked })
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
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
                        className="sm:w-52 h-8 text-xs font-mono text-emerald-700 dark:text-emerald-400 bg-zinc-50/50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 rounded-lg px-2.5 focus:outline-none focus:ring-2 focus:ring-zinc-900/20 dark:focus:ring-zinc-100/25 placeholder:text-zinc-400/70"
                      />
                    </div>

                    {/* Actions */}
                    <div className="col-span-2 sm:col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onMoveItem(actualIndex, 'up')}
                        disabled={actualIndex === 0}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveItem(actualIndex, 'down')}
                        disabled={actualIndex === envItems.length - 1}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                        title="Delete variable"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {itemIssues.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {itemIssues.map((issue, i) => (
                        <Badge key={i} tone={issue.severity === 'error' ? 'error' : 'working'}>
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>{issue.message}</span>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
