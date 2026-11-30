import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export function runtimePaths() {
  const root = process.env.WMS_ARTIFACT_RUNTIME || path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node');
  const node = path.join(root, 'bin', process.platform === 'win32' ? 'node.exe' : 'node');
  const modules = path.join(root, 'node_modules');
  if (!fs.existsSync(node) || !fs.existsSync(path.join(modules, '@oai/artifact-tool'))) {
    throw new Error('Excel runtime unavailable. Set WMS_ARTIFACT_RUNTIME to the bundled runtime node directory containing bin/node and node_modules/@oai/artifact-tool.');
  }
  return { node, modules };
}

export async function artifactTool(scratch) {
  const { modules } = runtimePaths();
  fs.mkdirSync(scratch, { recursive: true });
  const link = path.join(scratch, 'node_modules');
  if (!fs.existsSync(link)) fs.symlinkSync(modules, link, process.platform === 'win32' ? 'junction' : 'dir');
  const require = createRequire(path.join(scratch, 'loader.cjs'));
  return import(pathToFileURL(require.resolve('@oai/artifact-tool')).href);
}
