/**
 * Approve gate for the row ⋯ menu: every GitHub check must be green, except checks whose
 * name starts with `ai-` (case-insensitive). The PR-level `statusCheckRollup.state` cannot
 * skip named checks, so this walks `statusCheckRollup.contexts` instead.
 */

/** One node from `StatusCheckRollup.contexts`. CheckRun has `name`; StatusContext has `context`. */
export interface RollupContextNode {
  name?: string | null;
  status?: string | null;
  conclusion?: string | null;
  context?: string | null;
  state?: string | null;
}

const IGNORED_CHECK_PREFIX = 'ai-';

/** CheckRun conclusions that do not block approval. */
const CHECK_RUN_PASSING = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED']);

export function isIgnoredForApprove(name: string | null | undefined): boolean {
  return (name ?? '').trim().toLowerCase().startsWith(IGNORED_CHECK_PREFIX);
}

/**
 * True when no non-ignored check is pending or failing. No checks at all counts as passing.
 */
export function approveChecksPass(nodes: RollupContextNode[] | null | undefined): boolean {
  if (!nodes?.length) return true;

  for (const node of nodes) {
    // CheckRun (GitHub Actions and other check apps)
    if (node.name !== undefined && node.name !== null) {
      if (isIgnoredForApprove(node.name)) continue;
      if (node.status !== 'COMPLETED') return false;
      if (!CHECK_RUN_PASSING.has(node.conclusion ?? '')) return false;
      continue;
    }
    // StatusContext (legacy commit statuses)
    if (node.context !== undefined && node.context !== null) {
      if (isIgnoredForApprove(node.context)) continue;
      if (node.state !== 'SUCCESS') return false;
    }
    // Unknown union member (no name/context): ignore.
  }
  return true;
}
