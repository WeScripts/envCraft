export interface EnvItem {
  id: string;
  key: string;
  value: string;
  comment: string;
  isCommentLine: boolean;
  isEmptyLine: boolean;
  rawLine: string;
}

export interface BackupItem {
  filename: string;
  createdAt: string;
  size: number;
  content: string;
}

export type EnvProfile =
  | '.env'
  | '.env.local'
  | '.env.development'
  | '.env.production'
  | '.env.test';

export interface ProfileInfo {
  name: EnvProfile;
  exists: boolean;
  variableCount: number;
}

export interface ValidationIssue {
  itemId: string;
  key: string;
  severity: 'error' | 'warning';
  code: 'duplicate_key' | 'invalid_key' | 'empty_secret' | 'unquoted_whitespace';
  message: string;
}

export interface ExampleDiff {
  missingInEnv: EnvItem[];
  extraInEnv: EnvItem[];
  matchedCount: number;
}

export type ExportFormat = 'env' | 'json' | 'yaml' | 'docker' | 'shell';
export type AiAction = 'generate' | 'audit' | 'suggest_missing';
export type ActiveTab = 'editor' | 'example' | 'backups' | 'raw' | 'ai';
