import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'angular-frontend/package.json'));
const ts = require('typescript');
const routes = [];
function scan(file, prefix = '', protectedParent = false) {
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  const ast = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const props = Object.fromEntries(node.properties.filter(ts.isPropertyAssignment).map(p => [p.name.getText(ast), p.initializer]));
      if (props.path && ts.isStringLiteral(props.path)) {
        const segment = props.path.text;
        if (segment === '**') { routes.push({ path: '/**', redirect: '/dashboard', wildcard: true }); return; }
        const url = (prefix + '/' + segment).replace(/\/+/g, '/') || '/';
        const guarded = protectedParent || !!props.canActivate;
        if (props.children) { props.children.elements.forEach(child => visitChild(child, url, guarded)); return; }
        if (props.loadChildren) { scan('angular-frontend/src/app/pages/auth/auth.routes.ts', url, guarded); return; }
        let componentFile;
        if (props.loadComponent) {
          const match = props.loadComponent.getText(ast).match(/import\('([^']+)'\)/);
          if (match) componentFile = path.posix.join(path.posix.dirname(file), match[1]) + '.ts';
        } else if (props.component) {
          const name = props.component.getText(ast);
          for (const stmt of ast.statements) if (ts.isImportDeclaration(stmt) && stmt.importClause?.namedBindings?.getText(ast).includes(name)) {
            componentFile = path.posix.join(path.posix.dirname(file), stmt.moduleSpecifier.text) + '.ts';
          }
        }
        let selector = '', heading = '';
        if (componentFile) {
          const code = fs.readFileSync(path.join(root, componentFile), 'utf8');
          selector = code.match(/selector:\s*'([^']+)'/)?.[1] || '';
          const template = code.match(/templateUrl:\s*'([^']+)'/);
          const html = template ? fs.readFileSync(path.resolve(root, path.dirname(componentFile), template[1]), 'utf8') : code;
          heading = html.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/)?.[1] || '';
          heading = heading.replace(/<[^>]*>/g, '').replace(/{{[\s\S]*?}}/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
        }
        const roleText = props.data?.getText(ast).match(/role:\s*\[([^\]]*)\]/)?.[1] || '';
        const roles = [...roleText.matchAll(/'([^']+)'/g)].map(m => m[1]);
        const redirect = props.redirectTo?.text;
        routes.push({ path: url, protected: guarded, roles, ...(redirect !== undefined ? { redirect: redirect.startsWith('/') ? redirect : '/' + redirect } : { selector, heading, componentFile }) });
        return;
      }
    }
    ts.forEachChild(node, visit);
  }
  function visitChild(node, base, guarded) {
    const oldPrefix = prefix, oldGuard = protectedParent;
    prefix = base === '/' ? '' : base; protectedParent = guarded; visit(node);
    prefix = oldPrefix; protectedParent = oldGuard;
  }
  visit(ast);
}
scan('angular-frontend/src/app.routes.ts');
const files = ['angular-frontend/src/app/layout/component/app.menu.ts', 'angular-frontend/src/app/layout/component/app.topbar.ts', 'angular-frontend/src/app/pages/auth/post-login-choose.component.ts'];
const links = [];
for (const file of files) {
  const code = fs.readFileSync(path.join(root, file), 'utf8');
  for (const match of code.matchAll(/routerLink(?:=|:)\s*(?:"([^"\n]+)"|\[\s*'([^']+)'\s*\])/g)) {
    const target = match[1] || match[2]; if (target.startsWith('/')) links.push({ source: file, target });
  }
  for (const match of code.matchAll(/this\.router\.navigate\(\[([^\]]+)\]/g)) {
    const parts = [...match[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
    if (parts[0]?.startsWith('/')) links.push({ source: file, target: parts.join('/') });
  }
}
const uniqueLinks = [...new Map(links.map(l => [l.source + l.target, l])).values()];
const data = JSON.stringify({ routes, links: uniqueLinks }, null, 2) + '\n';
const inventory = '# Route inventory\n\nGenerated from Angular route configuration by `npm run test:discover`. Do not edit manually.\n\n' +
  'Routes inherit the parent AuthGuard. Child roles are declared metadata; canActivateChild is not wired, so role enforcement is not established. No dynamic path parameters exist. The wildcard redirects to /dashboard and can mask broken links. /auth/choose is unguarded.\n\n' +
  '| Route | Authentication | Declared roles | Expected heading / redirect | Source |\n|---|---|---|---|---|\n' +
  routes.map(r => `| ${r.path} | ${r.wildcard ? 'Redirect' : r.protected ? 'Required' : r.redirect ? 'Redirect to protected destination' : 'Public'} | ${(r.roles || []).join(', ')} | ${r.redirect || r.heading || 'Component root'} | ${r.componentFile || 'app.routes.ts'} |`).join('\n') +
  '\n\n## Navigation targets\n\nMenu entries also use query parameters (tab, etc.); these are views of the same route. Server-provided menus require authenticated runtime discovery. Only active layout components are scanned, not legacy unused layouts.\n\n' +
  '| Target | Registered | Source |\n|---|---|---|\n' + uniqueLinks.map(l => `| ${l.target} | ${routes.some(r => r.path === l.target) ? 'Yes' : 'NO'} | ${l.source} |`).join('\n') + '\n';
for (const [file, content] of [['routes.json', data], ['ROUTE_INVENTORY.md', inventory]]) {
  const dest = path.join(root, 'test', file);
  if (process.argv.includes('--check')) { if (!fs.existsSync(dest) || fs.readFileSync(dest, 'utf8') !== content) throw new Error(`${file} is stale: run npm run test:discover`); }
  else fs.writeFileSync(dest, content);
}
console.log(`Discovered ${routes.length} route records (${routes.filter(r => !r.wildcard).length} concrete URLs).`);
