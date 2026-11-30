import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const report = JSON.parse(fs.readFileSync(path.join(root, 'artifacts/results.json'), 'utf8'));
const specs = [];
function walk(suite) { for (const spec of suite.specs || []) if (spec.file.includes('module1-page-discovery')) specs.push(spec); for (const child of suite.suites || []) walk(child); }
report.suites.forEach(walk);
const tests = specs.flatMap(spec => spec.tests);
const count = status => tests.filter(t => t.results.at(-1)?.status === status).length;
const passed = count('passed'), skipped = count('skipped'), failed = count('failed') + count('timedOut') + count('interrupted');
const notRun = tests.length - passed - skipped - failed;
const registry = path.join(root, 'TEST_MODULES.md');
const old = fs.readFileSync(registry, 'utf8');
const line = `| M01 | Page Discovery & Route Health | Discover routes, render pages, check guards, refresh and internal links | ${tests.length} | ${passed} | ${failed} | Implemented; ${skipped} skipped/blocked; ${notRun} not run |`;
fs.writeFileSync(registry, old.replace(/^\| M01 .*$/m, line));
console.log(JSON.stringify({ total: tests.length, passed, failed, skipped, notRun, runnerErrors: report.errors?.length || 0 }, null, 2));
