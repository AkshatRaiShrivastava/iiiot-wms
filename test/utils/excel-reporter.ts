import type { Reporter, FullConfig, Suite, TestCase, TestResult, TestError, FullResult } from '../../angular-frontend/node_modules/@playwright/test/reporter';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

/** Serial asynchronous exports; test workers do not wait for Excel refreshes. */
export default class ExcelReporter implements Reporter {
  private config!: FullConfig;
  private tests: TestCase[] = [];
  private completed = new Map<string, TestResult>();
  private running = new Set<string>();
  private errors: TestError[] = [];
  private started = false;
  private ended = false;
  private dirty = false;
  private timer?: NodeJS.Timeout;
  private writer?: Promise<void>;
  private failure?: Error;
  private startedAt = new Date().toISOString();
  private lastWrite = 0;
  private interval = 3000;

  onBegin(config: FullConfig, suite: Suite) {
    this.config = config;
    this.tests = suite.allTests();
    const seconds = Number(process.env.WMS_EXCEL_REFRESH_SECONDS || 3);
    if (!Number.isFinite(seconds) || seconds < 1) throw new Error('WMS_EXCEL_REFRESH_SECONDS must be at least 1.');
    this.interval = seconds * 1000;
  }
  onTestBegin(test: TestCase) {
    this.started = true;
    this.running.add(test.id);
    this.queue();
  }
  onTestEnd(test: TestCase, result: TestResult) {
    this.started = true;
    this.running.delete(test.id);
    this.completed.set(test.id, result);
    this.queue();
  }
  onError(error: TestError) { this.errors.push(error); }

  private snapshot() {
    return {
      stats: { startTime: this.startedAt }, runId: this.startedAt, live: !this.ended,
      baseURL: String(this.config.projects[0]?.use?.baseURL || process.env.WMS_BASE_URL || 'http://localhost:4200'),
      updatedAt: new Date().toISOString(), errors: this.errors,
      suites: this.tests.map(test => {
        const file = path.relative(this.config.rootDir, test.location.file).split(path.sep).join('/');
        const titles: string[] = [];
        for (let suite: Suite | undefined = test.parent; suite; suite = suite.parent) {
          if (suite.type === 'describe') titles.unshift(suite.title);
        }
        const result = this.completed.get(test.id);
        const liveStatus = !this.ended && this.running.has(test.id) ? 'Running'
          : !this.ended && !result ? 'Pending' : undefined;
        const item = {
          projectName: test.parent.project()?.name || '', annotations: test.annotations,
          expectedStatus: test.expectedStatus, status: test.outcome(), liveStatus,
          results: result ? [{ status: result.status, duration: result.duration,
            startTime: result.startTime.toISOString(), errors: result.errors, retry: result.retry,
            annotations: result.annotations,
            attachments: result.attachments.map(({ name, contentType, path }) => ({ name, contentType, path })) }] : []
        };
        let suite: any = { title: titles.pop() || file, specs: [{
          title: test.title, file, line: test.location.line, tests: [item]
        }] };
        while (titles.length) suite = { title: titles.pop(), suites: [suite] };
        if (suite.title !== file) suite = { title: file, suites: [suite] };
        return suite;
      })
    };
  }
  private queue() {
    this.dirty = true;
    if (this.writer || this.timer || this.ended) return;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.writer = this.flush().finally(() => {
        this.writer = undefined;
        if (this.dirty && !this.ended) this.queue();
      });
    }, Math.max(0, this.interval - (Date.now() - this.lastWrite)));
  }
  private async flush() {
    this.dirty = false;
    const runtime = process.env.WMS_ARTIFACT_RUNTIME || path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node');
    const snapshotFile = path.join(__dirname, '../artifacts/excel-live-results.json');
    try {
      await fs.mkdir(path.dirname(snapshotFile), { recursive: true });
      await fs.writeFile(snapshotFile, JSON.stringify(this.snapshot()));
      await new Promise<void>((resolve, reject) => {
        execFile(path.join(runtime, 'bin', process.platform === 'win32' ? 'node.exe' : 'node'),
          [path.join(__dirname, 'excel-report.mjs'), snapshotFile], { timeout: 120000 }, (error, stdout, stderr) => {
            if (error) reject(new Error(stderr || error.message));
            else { process.stdout.write(stdout); resolve(); }
          });
      });
      this.failure = undefined;
    } catch (error) {
      this.failure = error as Error;
      console.error(`Excel refresh failed; last saved workbook retained: ${this.failure.message}`);
    } finally { this.lastWrite = Date.now(); }
  }
  async onEnd(result: FullResult) {
    if (!this.started) return; // --list never changes executed results.
    this.ended = true;
    if (this.timer) clearTimeout(this.timer);
    await this.writer;
    await this.flush(); // Final complete snapshot, including failed/interrupted runs.
    if (this.failure) return { status: 'failed' as const };
    return { status: result.status };
  }
}
