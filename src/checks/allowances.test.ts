import { describe, expect, test } from 'bun:test'
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SCRIPT = join(
  import.meta.dir,
  '../../skills/model-selection/scripts/allowances',
)
const HEADER = 'pool\twindow\tused%\tgone%\tresets'
const PAST = '2000-01-01T00:00:00Z'
const FUTURE = '2999-01-01T00:00:00Z'
const WEEK_MINUTES = 10080

// Runs the script against a stand-in codexbar that prints this report.
async function runAllowances(report: unknown[]) {
  const bin = await mkdtemp(join(tmpdir(), 'allowances-'))
  try {
    const codexbar = join(bin, 'codexbar')
    await writeFile(
      codexbar,
      `#!/bin/sh\ncat <<'REPORT'\n${JSON.stringify(report)}\nREPORT\n`,
    )
    await chmod(codexbar, 0o755)
    const run = Bun.spawnSync([SCRIPT], {
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    })
    return {
      exitCode: run.exitCode,
      rows: run.stdout.toString().split('\n').filter(Boolean),
      problems: run.stderr.toString().split('\n').filter(Boolean),
    }
  } finally {
    await rm(bin, { recursive: true, force: true })
  }
}

function weekly(usedPercent: number, resetsAt: string) {
  return { usedPercent, resetsAt, windowMinutes: WEEK_MINUTES }
}

describe('allowances', () => {
  test('lists each window with how much of it has gone', async () => {
    // Arrange: one window that has ended and one that has not begun.
    const report = [
      {
        provider: 'codex',
        usage: { primary: weekly(40.4, PAST), secondary: weekly(75, FUTURE) },
      },
    ]

    // Act
    const run = await runAllowances(report)

    // Assert
    expect(run.rows).toEqual([
      HEADER,
      `codex\tweekly\t40\t100\t${PAST}`,
      `codex\tweekly\t75\t0\t${FUTURE}`,
    ])
  })

  test('measures a window with no length as a calendar month', async () => {
    // Arrange: two weeks left of a month of 28 to 31 days.
    const inTwoWeeks = new Date(Date.now() + 14 * 86_400_000).toISOString()
    const report = [
      {
        provider: 'mistral',
        usage: { primary: { usedPercent: 10, resetsAt: inTwoWeeks } },
      },
    ]

    // Act
    const run = await runAllowances(report)
    const [, window, , gone] = run.rows[1].split('\t')

    // Assert
    expect(window).toBe('monthly')
    expect(Number(gone)).toBeGreaterThanOrEqual(50)
    expect(Number(gone)).toBeLessThanOrEqual(55)
  })

  test('takes only the named pools from antigravity', async () => {
    const report = [
      {
        provider: 'antigravity',
        usage: {
          primary: weekly(100, FUTURE),
          extraRateWindows: [
            { title: 'Gemini weekly', window: weekly(100, FUTURE) },
          ],
        },
      },
    ]

    const run = await runAllowances(report)

    expect(run.rows).toEqual([
      HEADER,
      `antigravity\tGemini weekly\t100\t0\t${FUTURE}`,
    ])
  })

  test('names a provider it cannot read, and lists the rest', async () => {
    const report = [
      { provider: 'claude', error: { message: 'signed out' } },
      { provider: 'codex', usage: { primary: weekly(5, FUTURE) } },
    ]

    const run = await runAllowances(report)

    expect(run).toEqual({
      exitCode: 0,
      rows: [HEADER, `codex\tweekly\t5\t0\t${FUTURE}`],
      problems: ['Cannot read the claude allowance: signed out'],
    })
  })

  test('fails when no provider reports usage', async () => {
    const run = await runAllowances([])

    expect(run).toEqual({
      exitCode: 1,
      rows: [],
      problems: ['Cannot read allowances: codexbar reported no usage'],
    })
  })
})
