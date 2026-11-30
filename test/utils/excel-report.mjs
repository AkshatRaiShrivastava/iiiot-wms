import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeReport } from './excel-data.mjs';
import { artifactTool } from './excel-runtime.mjs';

const testRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(testRoot, '..');
const outputDir = path.resolve(process.env.WMS_EXCEL_DIR || path.join(testRoot, 'outputs/wms-qa'));
const stateFile = path.join(outputDir, 'module-results.json');
const historyDir = path.join(outputDir, 'history');
const workbookFile = path.join(projectRoot, 'WMS_Test_Report.xlsx');
const evidenceRoot = path.join(testRoot, 'evidence');
await fs.mkdir(outputDir, { recursive: true });

const lockPath = path.join(outputDir, '.excel.lock');
async function acquireLock() {
  try { return await fs.open(lockPath, 'wx'); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    let owner;
    try { owner = JSON.parse(await fs.readFile(lockPath, 'utf8')); } catch {}
    if (Number.isInteger(owner?.pid)) try { process.kill(owner.pid, 0); } catch (probe) {
      if (probe.code === 'ESRCH') { await fs.unlink(lockPath); return fs.open(lockPath, 'wx'); }
    }
    throw new Error('Excel writer lock exists; another refresh may still be running.');
  }
}

function safeSheetName(module) { return `${module.id} ${module.name}`.replace(/[\\/*?:\[\]]/g, '').slice(0, 31); }
function safeRunId(runId) { return String(runId).replaceAll(':', '-').replaceAll('.', '-'); }
function displayReason(value = '') { return value.length > 700 ? `${value.slice(0, 700)}…` : value; }

async function readManualFields(SpreadsheetFile) {
  const saved = new Map();
  try {
    const input = await fs.readFile(workbookFile);
    const existing = await SpreadsheetFile.importXlsx(input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength));
    for (const sheet of existing.worksheets.items) {
      const used = sheet.getUsedRange();
      if (!used) continue;
      const values = used.values;
      const headerIndex = values.findIndex(row => row.includes('Test ID') && row.includes('Priority') && row.includes('Defect ID'));
      if (headerIndex < 0) continue;
      const headers = values[headerIndex];
      const idCol = headers.indexOf('Test ID'), priorityCol = headers.indexOf('Priority'), defectCol = headers.indexOf('Defect ID');
      for (const row of values.slice(headerIndex + 1)) if (row[idCol]) saved.set(String(row[idCol]), { priority: row[priorityCol] || '', defectId: row[defectCol] || '' });
    }
  } catch (error) { if (error.code !== 'ENOENT') console.warn(`Could not import manual workbook fields: ${error.message}`); }
  return saved;
}

async function collectEvidence(state) {
  for (const module of Object.values(state.modules)) for (const row of Object.values(module.rows)) {
    if (!['Failed', 'Interrupted', 'Flaky', 'Unexpected pass'].includes(row.status)) { row.evidencePath = ''; continue; }
    if (!row.evidenceCandidates?.length) continue;
    const dir = path.join(evidenceRoot, module.id, row.testId, safeRunId(row.runId));
    await fs.mkdir(dir, { recursive: true });
    const copied = [];
    for (const item of row.evidenceCandidates) try {
      const ext = path.extname(item.path) || (item.contentType === 'application/zip' ? '.zip' : '');
      const base = `${String(item.name || 'evidence').replace(/[^a-z0-9_-]+/gi, '-')}${ext}`;
      const target = path.join(dir, base);
      await fs.copyFile(item.path, target);
      copied.push(path.relative(projectRoot, target).split(path.sep).join('/'));
    } catch {}
    if (copied.length) {
      row.evidencePath = copied.find(v => /\.(png|jpg|jpeg)$/i.test(v)) || copied[0];
      row.evidenceHistory = [...new Set([...(row.evidenceHistory || []), ...copied])];
    }
  }
}

const lock = await acquireLock();
await lock.writeFile(JSON.stringify({ pid: process.pid }));
try {
  let previous;
  try { previous = JSON.parse(await fs.readFile(stateFile, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const reportPath = path.resolve(process.argv[2] || path.join(testRoot, 'artifacts/results.json'));
  const report = JSON.parse(await fs.readFile(reportPath, 'utf8'));
  const state = mergeReport(previous, report);
  const { Workbook, SpreadsheetFile } = await artifactTool(path.join(testRoot, 'artifacts/excel-runtime'));
  const manual = await readManualFields(SpreadsheetFile);
  for (const module of Object.values(state.modules)) for (const row of Object.values(module.rows)) {
    const saved = manual.get(row.testId); if (saved) { row.priority = saved.priority || row.priority; row.defectId = saved.defectId || row.defectId; }
  }
  await collectEvidence(state);
  const workbook = Workbook.create();
  const dashboard = workbook.worksheets.add('Dashboard');
  dashboard.showGridLines = false; dashboard.tabColor = '#0B6E69';
  dashboard.getRange('A1:N40').format.font = { name: 'Aptos', size: 10, color: '#243B53' };
  dashboard.getRange('A1:N1').merge(); dashboard.getRange('A1').values = [['WMS QA Automation Dashboard']];
  dashboard.getRange('A1').format = { fill: '#102A43', font: { name: 'Aptos Display', size: 20, bold: true, color: '#FFFFFF' }, rowHeight: 38, verticalAlignment: 'center' };
  dashboard.getRange('A2:N2').merge(); dashboard.getRange('A2').values = [[`${state.live ? 'LIVE RUN' : 'LAST COMPLETED RUN'} • ${state.lastImport}`]];
  dashboard.getRange('A2').format = { fill: '#D9EAF0', font: { italic: true, color: '#334E68' }, rowHeight: 24 };
  const modules = Object.values(state.modules).sort((a, b) => a.id.localeCompare(b.id));
  const all = modules.flatMap(m => Object.values(m.rows));
  const counts = status => all.filter(r => r.status === status).length;
  const isExecuted = r => !['Blocked', 'Skipped', 'Not run', 'Pending', 'Running'].includes(r.status);
  const executed = all.filter(isExecuted).length;
  const cards = [['Total tests', all.length], ['Executed', executed], ['Execution Coverage', all.length ? executed / all.length : 0], ['Passed', counts('Passed')], ['Failed', counts('Failed')], ['Pass Rate', executed ? counts('Passed') / executed : 0], ['Blocked', counts('Blocked')], ['Skipped', counts('Skipped')]];
  dashboard.getRange('A4:H4').values = [cards.map(c => c[0])]; dashboard.getRange('A5:H5').values = [cards.map(c => c[1])];
  dashboard.getRange('A4:H4').format = { fill: '#486581', font: { bold: true, color: '#FFFFFF' }, horizontalAlignment: 'center', rowHeight: 24 };
  dashboard.getRange('A5:H5').format = { fill: '#F0F4F8', font: { bold: true, size: 16, color: '#102A43' }, horizontalAlignment: 'center', rowHeight: 32 };
  dashboard.getRange('C5').setNumberFormat('0.0%'); dashboard.getRange('F5').setNumberFormat('0.0%');
  const dashHeaders = ['Module', 'Module Name', 'Total', 'Executed', 'Execution Coverage', 'Passed', 'Failed', 'Blocked', 'Skipped', 'Pass Rate', 'Current Executed', 'Current Failed', 'Current Blocked'];
  dashboard.getRange('A8:M8').values = [dashHeaders];
  const dashRows = modules.map(m => {
    const rows = Object.values(m.rows), current = rows.filter(r => r.runId === m.lastRunId), moduleExecuted = rows.filter(isExecuted).length;
    return [m.id, titleCase(m.name), rows.length, moduleExecuted, rows.length ? moduleExecuted / rows.length : 0,
      ...['Passed','Failed','Blocked','Skipped'].map(s => rows.filter(r => r.status === s).length),
      moduleExecuted ? rows.filter(r => r.status === 'Passed').length / moduleExecuted : 0,
      current.filter(isExecuted).length, current.filter(r => r.status === 'Failed').length, current.filter(r => r.status === 'Blocked').length];
  });
  if (dashRows.length) dashboard.getRange(`A9:M${8 + dashRows.length}`).values = dashRows;
  dashboard.getRange(`E9:E${8 + dashRows.length}`).setNumberFormat('0.0%'); dashboard.getRange(`J9:J${8 + dashRows.length}`).setNumberFormat('0.0%');
  dashboard.getRange('A8:K8').format = { fill: '#243B53', font: { bold: true, color: '#FFFFFF' }, horizontalAlignment: 'center', rowHeight: 26 };
  dashboard.tables.add(`A8:M${8 + dashRows.length}`, true, 'ModuleSummary').style = 'TableStyleMedium2';
  const chartStartRow = 11 + dashRows.length;
  const chartEndRow = chartStartRow + 16;
  const failureRow = chartEndRow + 2;
  const chart = dashboard.charts.add('bar', [dashboard.getRange(`A8:A${8 + dashRows.length}`), dashboard.getRange(`C8:C${8 + dashRows.length}`), dashboard.getRange(`D8:D${8 + dashRows.length}`)]); chart.titleText = 'Execution by Module'; chart.setPosition(`A${chartStartRow}`, `H${chartEndRow}`);
  dashboard.getRange(`A${failureRow}:F${failureRow}`).values = [['Critical / High failures', 'Test ID', 'Page URL', 'Issue URL', 'Priority', 'Defect ID']];
  dashboard.getRange(`A${failureRow}:F${failureRow}`).format = { fill: '#9B1C1C', font: { bold: true, color: '#FFFFFF' } };
  const serious = all.filter(r => r.status === 'Failed' && ['Critical', 'High'].includes(r.priority));
  if (serious.length) dashboard.getRange(`A${failureRow + 1}:F${failureRow + serious.length}`).values = serious.map(r => [r.moduleName, r.testId, r.pageUrl, r.issueUrls || '', r.priority, r.defectId]);
  dashboard.freezePanes.freezeRows(8);
  [18, 25, 20, 12, 18, 12, 12, 12, 12, 14, 18, 15, 15].forEach((w, i) => dashboard.getRangeByIndexes(0, i, failureRow + 10, 1).format.columnWidth = w);

  const summaries = [];
  const headers = ['Test ID','Module Name','Page Name','Page URL','Test Scenario','Expected Result','Actual Result','Status','Priority','Failure Reason','Evidence','Execution Date & Time','Duration','Defect ID','Result Freshness','Issue URL(s)','Test Source'];
  for (const module of modules) {
    const sheetName = safeSheetName(module), sheet = workbook.worksheets.add(sheetName), rows = Object.values(module.rows);
    sheet.showGridLines = false; sheet.tabColor = '#486581';
    sheet.getRange('A1:Q1').merge(); sheet.getRange('A1').values = [[`${module.id} • ${titleCase(module.name)}`]];
    sheet.getRange('A1').format = { fill: '#102A43', font: { name: 'Aptos Display', size: 18, bold: true, color: '#FFFFFF' }, rowHeight: 36 };
    sheet.getRange('A2:Q2').merge(); sheet.getRange('A2').values = [['Latest stored result per test. “Stale” means the test was retained from an earlier filtered run.']];
    sheet.getRange('A2').format = { fill: '#D9EAF0', font: { italic: true, color: '#334E68' }, rowHeight: 24 };
    sheet.getRange('A4:Q4').values = [headers]; sheet.getRange('A4:Q4').format = { fill: '#243B53', font: { bold: true, color: '#FFFFFF' }, horizontalAlignment: 'center', verticalAlignment: 'center', rowHeight: 30 };
    const start = 5, end = start + rows.length - 1;
    const values = rows.map(r => [r.testId, r.moduleName, r.pageName, r.pageUrl, r.scenario, r.expectedResult, r.actualResult, r.status, r.priority, displayReason(r.reason), '', new Date(r.checkedAt), r.duration, r.defectId, r.runId === module.lastRunId ? 'Current run' : 'Stale', r.issueUrls || '', r.source]);
    sheet.getRange(`A${start}:Q${end}`).values = values;
    rows.forEach((r, i) => { if (r.evidencePath) sheet.getRange(`K${start + i}`).formulas = [[`=HYPERLINK("${r.evidencePath}","Open evidence")`]]; });
    sheet.getRange(`A${start}:Q${end}`).format.wrapText = true; sheet.getRange(`A${start}:Q${end}`).format.verticalAlignment = 'top';
    sheet.getRange(`L${start}:L${end}`).setNumberFormat('yyyy-mm-dd hh:mm:ss'); sheet.getRange(`M${start}:M${end}`).setNumberFormat('0.000');
    const table = sheet.tables.add(`A4:Q${end}`, true, `${module.id}TestCases`); table.style = 'TableStyleMedium2'; table.showFilterButton = true;
    [['Failed','#FDE8E7','#9B1C1C'],['Blocked','#FFF3CD','#795300'],['Passed','#E3F9E5','#147D64']].forEach(([status, fill, color]) => sheet.getRange(`H${start}:H${end}`).conditionalFormats.add('cellIs', { operator: 'equal', formula: `"${status}"`, format: { fill, font: { color, bold: true } } }));
    const widths = [16,20,28,45,46,46,46,14,12,58,18,22,12,16,16,50,35]; widths.forEach((w, i) => sheet.getRangeByIndexes(0, i, end, 1).format.columnWidth = w);
    for (let i = start; i <= end; i++) sheet.getRange(`A${i}:Q${i}`).format.rowHeight = 56;
    sheet.freezePanes.freezeRows(4); sheet.freezePanes.freezeColumns(2);
    summaries.push({ module: module.id, sheet: sheetName, total: rows.length, passed: rows.filter(r => r.status === 'Passed').length, failed: rows.filter(r => r.status === 'Failed').length, blocked: rows.filter(r => r.status === 'Blocked').length });
  }
  workbook.recalculate();
  const errors = await workbook.inspect({ kind: 'match', searchTerm: '#REF!|#DIV/0!|#VALUE!|#NAME\\?|#NUM!|#SPILL!|#CALC!', options: { useRegex: true, maxResults: 20 }, maxChars: 2000 });
  if (/"match"/.test(errors.ndjson)) throw new Error(`Spreadsheet formula error: ${errors.ndjson}`);
  const exported = await SpreadsheetFile.exportXlsx(workbook); await exported.save(`${workbookFile}.tmp`);
  await fs.writeFile(`${stateFile}.tmp`, JSON.stringify(state, null, 2) + '\n');
  await fs.rename(`${workbookFile}.tmp`, workbookFile); await fs.rename(`${stateFile}.tmp`, stateFile);
  if (!state.live) { await fs.mkdir(historyDir, { recursive: true }); await fs.writeFile(path.join(historyDir, `${safeRunId(state.activeRunId)}.json`), JSON.stringify(state, null, 2) + '\n'); }
  console.log(`Excel report updated: ${workbookFile}`); console.log(JSON.stringify(summaries));
} finally { await lock.close(); await fs.unlink(lockPath).catch(() => {}); }

function titleCase(value) { return String(value || '').replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase()); }
