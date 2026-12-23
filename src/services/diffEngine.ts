import type { ChangeType, DocumentFileType } from '../types/domain';

export interface DiffRow {
  id: string;
  type: 'unchanged' | ChangeType;
  oldLineNo: number | null;
  newLineNo: number | null;
  oldText: string;
  newText: string;
  section: string;
  changeIndex: number | null;
}

export interface DiffSummary {
  added: number;
  removed: number;
  modified: number;
  unchanged: number;
  totalChanges: number;
}

export function canClientDiff(fileType: DocumentFileType): boolean {
  return fileType === 'txt' || fileType === 'md' || fileType === 'json' || fileType === 'csv';
}

function normalizeContent(text: string, fileType?: DocumentFileType): string[] {
  let content = text.replace(/\r\n/g, '\n');
  if (fileType === 'json') {
    try {
      content = JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      // Keep raw text when JSON is malformed so users can still compare it.
    }
  }
  return content.split('\n');
}

function detectSection(line: string, fallback: string): string {
  const trimmed = line.trim();
  if (/^#{1,4}\s+/.test(trimmed)) return trimmed.replace(/^#{1,4}\s+/, '');
  const numbered = trimmed.match(/^(\d+(?:\.\d+)*)\s+([A-Z][\w\s&-]{2,40})/);
  if (numbered) return `Section ${numbered[1]} ${numbered[2].trim()}`;
  const jsonKey = trimmed.match(/^"([^"]{2,32})"\s*:/);
  if (jsonKey) return `$.${jsonKey[1]}`;
  return fallback;
}

/**
 * Computes line-level LCS diff with adjacent removed+added collapsed into modified rows.
 * shortcut: LCS matrix is O(n*m), fine for docs up to ~1,500 lines; switch to Myers/backend diff beyond that.
 */
export function computeTextDiff(
  beforeRaw: string,
  afterRaw: string,
  fileType?: DocumentFileType
): { rows: DiffRow[]; summary: DiffSummary } {
  const a = normalizeContent(beforeRaw, fileType);
  const b = normalizeContent(afterRaw, fileType);

  const n = a.length;
  const m = b.length;

  // Fallback for very large files to avoid excessive memory allocation.
  const useSimple = n * m > 2_000_000;
  const rawOps: Array<{ kind: 'eq' | 'del' | 'add'; oldIdx: number | null; newIdx: number | null }> = [];

  if (useSimple) {
    const maxLen = Math.max(n, m);
    for (let i = 0; i < maxLen; i++) {
      const hasA = i < n;
      const hasB = i < m;
      if (hasA && hasB && a[i] === b[i]) {
        rawOps.push({ kind: 'eq', oldIdx: i, newIdx: i });
      } else {
        if (hasA) rawOps.push({ kind: 'del', oldIdx: i, newIdx: null });
        if (hasB) rawOps.push({ kind: 'add', oldIdx: null, newIdx: i });
      }
    }
  } else {
    const dp: Int32Array[] = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        if (a[i] === b[j]) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        rawOps.push({ kind: 'eq', oldIdx: i, newIdx: j });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        rawOps.push({ kind: 'del', oldIdx: i, newIdx: null });
        i++;
      } else {
        rawOps.push({ kind: 'add', oldIdx: null, newIdx: j });
        j++;
      }
    }
    while (i < n) rawOps.push({ kind: 'del', oldIdx: i++, newIdx: null });
    while (j < m) rawOps.push({ kind: 'add', oldIdx: null, newIdx: j++ });
  }

  // Pair adjacent deletions + insertions into 'modified' rows for cleaner reading.
  const rows: DiffRow[] = [];
  const summary: DiffSummary = { added: 0, removed: 0, modified: 0, unchanged: 0, totalChanges: 0 };
  let section = 'Document Header';
  let changeCounter = 0;

  let k = 0;
  while (k < rawOps.length) {
    const op = rawOps[k];
    if (op.kind === 'eq') {
      const text = a[op.oldIdx!];
      section = detectSection(text, section);
      rows.push({
        id: `diff-${k}`,
        type: 'unchanged',
        oldLineNo: op.oldIdx! + 1,
        newLineNo: op.newIdx! + 1,
        oldText: text,
        newText: text,
        section,
        changeIndex: null,
      });
      summary.unchanged++;
      k++;
      continue;
    }

    // Collect contiguous del/add block
    const dels: number[] = [];
    const adds: number[] = [];
    while (k < rawOps.length && rawOps[k].kind !== 'eq') {
      if (rawOps[k].kind === 'del') dels.push(rawOps[k].oldIdx!);
      else adds.push(rawOps[k].newIdx!);
      k++;
    }

    const pairCount = Math.min(dels.length, adds.length);
    for (let p = 0; p < pairCount; p++) {
      const oldText = a[dels[p]];
      const newText = b[adds[p]];
      section = detectSection(newText, section);
      rows.push({
        id: `diff-mod-${dels[p]}-${adds[p]}`,
        type: 'modified',
        oldLineNo: dels[p] + 1,
        newLineNo: adds[p] + 1,
        oldText,
        newText,
        section,
        changeIndex: changeCounter++,
      });
      summary.modified++;
    }
    for (let p = pairCount; p < dels.length; p++) {
      const oldText = a[dels[p]];
      section = detectSection(oldText, section);
      rows.push({
        id: `diff-del-${dels[p]}`,
        type: 'removed',
        oldLineNo: dels[p] + 1,
        newLineNo: null,
        oldText,
        newText: '',
        section,
        changeIndex: changeCounter++,
      });
      summary.removed++;
    }
    for (let p = pairCount; p < adds.length; p++) {
      const newText = b[adds[p]];
      section = detectSection(newText, section);
      rows.push({
        id: `diff-add-${adds[p]}`,
        type: 'added',
        oldLineNo: null,
        newLineNo: adds[p] + 1,
        oldText: '',
        newText,
        section,
        changeIndex: changeCounter++,
      });
      summary.added++;
    }
  }

  summary.totalChanges = summary.added + summary.removed + summary.modified;
  return { rows, summary };
}
