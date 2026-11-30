import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeReport } from './excel-data.mjs';

function report(module, title, status = 'passed', annotations = []) {
  return { stats: { startTime: '2026-11-11T10:00:00Z' }, suites: [{ title: '', specs: [{
    file: `module${module}-example/case.spec.ts`, line: 1, title,
    tests: [{ projectName: 'chromium', status: 'expected', expectedStatus: 'passed', annotations,
      results: [{ status, duration: 100, errors: [] }] }],
  }] }] };
}

test('new modules retain existing modules; partial reruns retain unselected rows', () => {
  let state = mergeReport(null, report(1, 'M01-TC001 first'));
  state = mergeReport(state, report(1, 'M01-TC002 second'));
  state = mergeReport(state, report(2, 'M02-TC001 next module'));
  state = mergeReport(state, report(1, 'M01-TC001 first', 'failed'));
  assert.equal(Object.keys(state.modules).length, 2);
  assert.equal(Object.keys(state.modules.M01.rows).length, 2);
  assert.equal(Object.keys(state.modules.M02.rows).length, 1);
  assert.equal(Object.values(state.modules.M01.rows).find(r => r.ids === 'M01-TC001').status, 'Failed');
});

test('blocked, skipped and unexecuted cases cannot become passes', () => {
  const blocked = mergeReport(null, report(1, 'M01-TC001 blocked', 'skipped', [{ description: 'BLOCKED: missing account' }]));
  assert.equal(Object.values(blocked.modules.M01.rows)[0].status, 'Blocked');
  const skipped = mergeReport(null, report(1, 'M01-TC002 skipped', 'skipped'));
  assert.equal(Object.values(skipped.modules.M01.rows)[0].status, 'Skipped');
  const unexecuted = report(1, 'M01-TC003 unexecuted');
  unexecuted.suites[0].specs[0].tests[0].results = [];
  assert.equal(Object.values(mergeReport(null, unexecuted).modules.M01.rows)[0].status, 'Not run');
});

test('repeated imports are idempotent and retain browser projects separately', () => {
  const data = report(1, 'M01-TC001 example');
  data.suites[0].specs[0].tests.push({ ...data.suites[0].specs[0].tests[0], projectName: 'firefox' });
  const state = mergeReport(null, data);
  assert.deepEqual(mergeReport(state, data), state);
  assert.equal(Object.keys(state.modules.M01.rows).length, 2);
});

test('invalid report and unknown module paths fail visibly', () => {
  assert.throws(() => mergeReport(null, {}), /executed Playwright/);
  const data = report(1, 'example');
  data.suites[0].specs[0].file = 'unregistered/case.spec.ts';
  assert.throws(() => mergeReport(null, data), /Cannot identify module/);
});

test('live runs replace old results with pending/running, then final results', () => {
  const data = report(1, 'M01-TC001 example');
  const prior = mergeReport(null, data);
  data.live = true;
  data.updatedAt = '2026-11-11T10:01:00Z';
  const current = data.suites[0].specs[0].tests[0];
  current.results = [];
  current.liveStatus = 'Pending';
  let state = mergeReport(prior, data);
  assert.equal(Object.values(state.modules.M01.rows)[0].status, 'Pending');
  current.liveStatus = 'Running';
  state = mergeReport(state, data);
  assert.equal(Object.values(state.modules.M01.rows)[0].status, 'Running');
  data.live = false;
  current.results = [{ status: 'passed', duration: 100 }];
  state = mergeReport(state, data);
  assert.equal(Object.values(state.modules.M01.rows)[0].status, 'Passed');
  assert.equal(Object.keys(state.modules.M01.rows).length, 1);
});

test('records the exact test URL and expands broken target paths to full issue URLs', () => {
  const data = report(1, 'M01-TC010 broken route', 'failed', [
    { type: 'test-url', description: 'http://localhost:4200/auth/choose' },
  ]);
  data.baseURL = 'http://localhost:4200';
  data.suites[0].specs[0].tests[0].results[0].errors = [{
    message: 'Broken links: { "target": "/master/passcode" } and 500 http://localhost:8082/api/v1/items'
  }];
  const row = Object.values(mergeReport(null, data).modules.M01.rows)[0];
  assert.equal(row.testUrl, 'http://localhost:4200/auth/choose');
  assert.equal(row.issueUrls, 'http://localhost:8082/api/v1/items\nhttp://localhost:4200/master/passcode');
});

test('uses the described route URL when a blocked test never opened a page', () => {
  const data = report(1, 'M01-TC003 blocked route', 'skipped', [{ description: 'BLOCKED: missing admin' }]);
  data.baseURL = 'http://localhost:4200';
  data.suites[0].title = '/users-rbac authenticated';
  const row = Object.values(mergeReport(null, data).modules.M01.rows)[0];
  assert.equal(row.testUrl, 'http://localhost:4200/users-rbac');
});
