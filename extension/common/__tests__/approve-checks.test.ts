import { describe, expect, it } from 'vitest';
import { approveChecksPass, isIgnoredForApprove } from '../approve-checks';

describe('approveChecksPass', () => {
  it('passes when there are no checks', () => {
    expect(approveChecksPass(null)).toBe(true);
    expect(approveChecksPass([])).toBe(true);
  });

  it('passes when all CheckRuns are completed green', () => {
    expect(
      approveChecksPass([
        { name: 'build', status: 'COMPLETED', conclusion: 'SUCCESS' },
        { name: 'lint', status: 'COMPLETED', conclusion: 'NEUTRAL' },
        { name: 'optional', status: 'COMPLETED', conclusion: 'SKIPPED' },
      ])
    ).toBe(true);
  });

  it('blocks on a failing check', () => {
    expect(
      approveChecksPass([
        { name: 'build', status: 'COMPLETED', conclusion: 'SUCCESS' },
        { name: 'test', status: 'COMPLETED', conclusion: 'FAILURE' },
      ])
    ).toBe(false);
  });

  it('blocks on a pending check run', () => {
    expect(
      approveChecksPass([{ name: 'build', status: 'IN_PROGRESS', conclusion: null }])
    ).toBe(false);
  });

  it('ignores ai-* checks even when they fail or are pending', () => {
    expect(
      approveChecksPass([
        { name: 'build', status: 'COMPLETED', conclusion: 'SUCCESS' },
        { name: 'ai-review', status: 'COMPLETED', conclusion: 'FAILURE' },
        { name: 'AI-Scan', status: 'IN_PROGRESS', conclusion: null },
      ])
    ).toBe(true);
  });

  it('applies the same rules to StatusContext nodes', () => {
    expect(approveChecksPass([{ context: 'ci/legacy', state: 'SUCCESS' }])).toBe(true);
    expect(approveChecksPass([{ context: 'ci/legacy', state: 'PENDING' }])).toBe(false);
    expect(approveChecksPass([{ context: 'ai-bot', state: 'FAILURE' }])).toBe(true);
  });

  it('ignores unknown union nodes', () => {
    expect(approveChecksPass([{}])).toBe(true);
  });
});

describe('isIgnoredForApprove', () => {
  it('matches the ai- prefix only', () => {
    expect(isIgnoredForApprove('ai-review')).toBe(true);
    expect(isIgnoredForApprove('  AI-review')).toBe(true);
    expect(isIgnoredForApprove('build-ai-x')).toBe(false);
    expect(isIgnoredForApprove(null)).toBe(false);
  });
});
