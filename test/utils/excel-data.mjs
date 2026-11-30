export function clean(value = '') {
  return String(value).replace(/\u001b\[[0-9;]*m/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
}

const titleCase = value => String(value || '').replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());

function actualFor(status, url, issues, reason) {
  const where = url ? ` at ${url}` : '';
  if (status === 'Passed') return `Observed the expected behavior${where}.`;
  if (status === 'Blocked') return `Execution was blocked${where}: ${reason.split('\n')[0] || 'prerequisite unavailable'}`;
  if (status === 'Pending' || status === 'Running') return `${status}${where}.`;
  return `Observed ${status.toLowerCase()}${issues[0] || url ? ` at ${issues[0] || url}` : ''}: ${reason.split('\n')[0] || 'see Playwright evidence'}`;
}

function assignStableIds(module) {
  const used = new Set(Object.values(module.rows).map(r => r.testId).filter(Boolean));
  let next = 1;
  for (const row of Object.values(module.rows)) {
    if (row.testId) continue;
    while (used.has(`${module.id}-TC${String(next).padStart(3, '0')}`)) next++;
    row.testId = `${module.id}-TC${String(next++).padStart(3, '0')}`;
    used.add(row.testId);
  }
}

export function mergeReport(previous, report) {
  const modules = structuredClone(previous?.modules || {});
  const runTime = report.stats?.startTime;
  if (!runTime || !Array.isArray(report.suites)) throw new Error('Expected an executed Playwright JSON report.');
  const runId = report.runId || runTime;
  let imported = 0;
  const configuredBase = report.baseURL || report.config?.projects?.[0]?.use?.baseURL || 'http://localhost:4200';
  const baseURL = new URL(configuredBase).origin;
  function visit(suite, parents = []) {
    const contexts = suite.title ? [...parents, suite.title] : parents;
    for (const spec of suite.specs || []) {
      const match = spec.file.replaceAll('\\', '/').match(/(?:^|\/)module(\d+)-([^/]+)\//);
      if (!match) throw new Error(`Cannot identify module from ${spec.file}; use modules/moduleN-name/.`);
      const id = `M${match[1].padStart(2, '0')}`;
      const module = modules[id] ||= { id, name: match[2].replaceAll('-', ' '), rows: {} };
      module.lastRunId = runId;
      module.lastRunAt = report.updatedAt || runTime;
      for (const test of spec.tests || []) {
        const result = test.results?.at(-1);
        const annotations = [...(test.annotations || []), ...(result?.annotations || [])];
        const reason = [...new Set(annotations.filter(a => !['test-url', 'issue-url', 'priority'].includes(a.type)).map(a => a.description).filter(Boolean))].join('\n');
        const testUrls = [...new Set(annotations.filter(a => a.type === 'test-url').map(a => a.description).filter(Boolean))];
        const annotatedIssues = annotations.filter(a => a.type === 'issue-url').map(a => a.description).filter(Boolean);
        let status = !result ? 'Not run' : ({ passed: 'Passed', failed: 'Failed', timedOut: 'Failed', interrupted: 'Interrupted', skipped: /BLOCKED/i.test(reason) ? 'Blocked' : 'Skipped' })[result.status] || 'Not run';
        if (result?.status === 'passed' && test.status === 'flaky') status = 'Flaky';
        if (result?.status === 'passed' && test.expectedStatus === 'failed') status = 'Unexpected pass';
        if (report.live && ['Pending', 'Running'].includes(test.liveStatus)) status = test.liveStatus;
        const key = JSON.stringify([spec.file, contexts, spec.title, test.projectName]);
        const old = module.rows[key] || {};
        const errors = (result?.errors || []).map(e => clean(e.message || e.value || '')).join('\n');
        const errorText = clean([reason, errors].filter(Boolean).join('\n'));
        const absoluteIssues = [...errorText.matchAll(/https?:\/\/[^\s"'<>\])}]+/g)].map(m => m[0].replace(/[.,;:]$/, ''));
        const targetPaths = [...errorText.matchAll(/"target":\s*"(\/[^"?#]*)/g)].map(m => m[1]);
        const describedRoute = contexts.map(value => value.match(/^(\/\S*)\s+(?:authenticated|public)$/)?.[1]).filter(Boolean).at(-1) || spec.title.match(/direct access\s+(\/\S*)\s+requires authentication/)?.[1];
        const issueUrls = [...new Set([...annotatedIssues.map(value => value.replace(/^\d{3}\s+/, '')), ...absoluteIssues, ...targetPaths.map(target => new URL(target, baseURL).href)])];
        const pageUrl = testUrls.at(-1) || (describedRoute ? new URL(describedRoute, baseURL).href : '');
        const legacyIds = [...new Set(spec.title.match(/M\d+-TC\d+/g) || [])].join(', ');
        const scenario = spec.title.replace(/M\d+-TC\d+\s*/g, '').trim();
        module.rows[key] = {
          ...old, ids: legacyIds, legacyIds, moduleName: titleCase(module.name), context: contexts.filter(c => c !== spec.file).join(' / ') || 'Module-wide', pageName: contexts.filter(c => c !== spec.file).at(-1) || 'Module-wide', pageUrl, testUrl: pageUrl,
          scenario, expectedResult: `The application satisfies the automated assertion: ${scenario}`,
          actualResult: actualFor(status, pageUrl, issueUrls, errorText), status,
          priority: old.priority || annotations.find(a => a.type === 'priority')?.description || 'Medium', defectId: old.defectId || '',
          duration: ['Pending', 'Running'].includes(status) ? null : result && result.status !== 'skipped' ? result.duration / 1000 : null,
          checkedAt: ['Pending', 'Running'].includes(status) ? report.updatedAt || runTime : result?.startTime || runTime,
          runId, issueUrls: issueUrls.join('\n'), issueUrlList: issueUrls, reason: errorText, source: `${spec.file}:${spec.line}`, project: test.projectName || '',
          evidenceCandidates: (result?.attachments || []).filter(a => a.path).map(a => ({ name: a.name, contentType: a.contentType, path: a.path })), evidenceHistory: old.evidenceHistory || [],
        };
        imported++;
      }
    }
    for (const child of suite.suites || []) visit(child, contexts);
  }
  report.suites.forEach(s => visit(s));
  if (!imported) throw new Error('No module test cases found; the existing workbook was not changed.');
  for (const module of Object.values(modules)) assignStableIds(module);
  return { version: 2, modules, activeRunId: runId, lastImport: report.updatedAt || runTime, live: !!report.live, runnerErrors: (report.errors || []).map(e => clean(e.message || '')).join('\n') };
}
