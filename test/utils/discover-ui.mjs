import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(testRoot, '..');
const routeInventory = JSON.parse(fs.readFileSync(path.join(testRoot, 'routes.json'), 'utf8'));

function templateFor(componentFile) {
  const source = fs.readFileSync(path.join(projectRoot, componentFile), 'utf8');
  const match = source.match(/templateUrl:\s*['"]([^'"]+)['"]/);
  if (!match) return { file: componentFile, html: source };
  const file = path.posix.normalize(path.posix.join(path.posix.dirname(componentFile), match[1]));
  return { file, html: fs.readFileSync(path.join(projectRoot, file), 'utf8') };
}

function openingTags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gis'))].map(match => match[0]);
}

const pages = routeInventory.routes
  .filter(route => route.componentFile && route.protected && !route.redirect && !route.wildcard)
  .map(route => {
    const template = templateFor(route.componentFile);
    const inputs = openingTags(template.html, 'input');
    const selects = openingTags(template.html, 'select');
    const buttons = openingTags(template.html, 'button');
    const searchInputs = inputs.filter(tag => /type\s*=\s*['"]search['"]/i.test(tag)
      || /placeholder\s*=\s*['"][^'"]*(?:search|find)[^'"]*['"]/i.test(tag));
    const filterSelects = selects.filter(tag => /(?:ngModel|ngModelChange|change)[^>]*(?:filter|applyFilter)/i.test(tag));
    const requiredControls = [...inputs, ...openingTags(template.html, 'textarea'), ...selects]
      .filter(tag => /(?:^|\s)(?:required|\[required\])(?:\s|=|>|$)/i.test(tag));
    const tableCount = (template.html.match(/<(?:p-table|table)\b/gi) || []).length;
    const sortableCount = (template.html.match(/pSortableColumn|sortField|p-sortIcon/gi) || []).length;
    const paginatorCount = (template.html.match(/paginator|p-paginator|Rows per page/gi) || []).length;
    const dialogCount = (template.html.match(/<p-dialog\b|role\s*=\s*['"]dialog['"]|class\s*=\s*['"][^'"]*(?:modal|dialog)[^'"]*['"]/gi) || []).length;
    const fileInputCount = inputs.filter(tag => /type\s*=\s*['"]file['"]/i.test(tag)).length;
    const downloadControlCount = (template.html.match(/<(?:button|a)\b[\s\S]{0,400}?(?:download|export)[\s\S]{0,400}?<\/(?:button|a)>/gi) || []).length;
    return {
      path: route.path,
      selector: route.selector,
      componentFile: route.componentFile,
      templateFile: template.file,
      searchCount: searchInputs.length,
      selectCount: selects.length,
      filterSelectCount: filterSelects.length,
      requiredCount: requiredControls.length,
      formCount: (template.html.match(/<form\b/gi) || []).length,
      tableCount,
      sortableCount,
      paginatorCount,
      buttonCount: buttons.length,
      dialogCount,
      fileInputCount,
      downloadControlCount,
    };
  });

const output = JSON.stringify({ generatedAt: new Date().toISOString(), pages }, null, 2) + '\n';
const destination = path.join(testRoot, 'ui-inventory.json');
if (process.argv.includes('--check')) {
  if (!fs.existsSync(destination)) throw new Error('ui-inventory.json is missing: run npm run test:discover');
  const existing = JSON.parse(fs.readFileSync(destination, 'utf8'));
  if (JSON.stringify(existing.pages) !== JSON.stringify(pages)) {
    throw new Error('ui-inventory.json is stale: run npm run test:discover');
  }
} else {
  fs.writeFileSync(destination, output);
}

console.log(`Discovered UI controls on ${pages.length} authenticated pages: ${pages.filter(p => p.searchCount).length} search, ${pages.filter(p => p.filterSelectCount).length} filter, ${pages.filter(p => p.selectCount).length} dropdown, ${pages.filter(p => p.requiredCount).length} required-input pages.`);
