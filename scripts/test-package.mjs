// Installs the packed library in a throwaway project and uses it as an app would:
// loads it as ESM and CommonJS and type-checks it with each moduleResolution.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url));
const app = mkdtempSync(join(tmpdir(), 'win95ui-package-'));
const modules = join(app, 'node_modules');

const run = async (name, args) => {
  try {
    await promisify(execFile)(process.execPath, args, { cwd: app });
    console.log(`ok    ${name}`);
  } catch (error) {
    console.error(`FAIL  ${name}\n${error.stdout}${error.stderr}`);
    process.exitCode = 1;
  }
};

const install = (dir, { without = [] } = {}) => {
  mkdirSync(dir);
  for (const name of readdirSync(join(root, 'node_modules'))) {
    if (!name.startsWith('.') && !without.includes(name)) {
      symlinkSync(join(root, 'node_modules', name), join(dir, name), 'junction');
    }
  }
};

const USE = `
import { createElement } from 'react';
import { Button, VirtualDataGrid, layoutDiagram } from 'win95ui';
import type { DataGridColumn, DiagramNode } from 'win95ui';
import { CodeEditor } from 'win95ui/code-editor';
import 'win95ui/styles.css';

const columns: DataGridColumn<{ id: number }>[] = [{ key: 'id', header: 'Id', accessor: (row) => row.id }];
const nodes: DiagramNode[] = layoutDiagram([], []);
// @ts-expect-error if the types did not resolve, everything would be \`any\` and this would pass
const wrong: number = nodes;
export const all = [createElement(Button), VirtualDataGrid, CodeEditor, columns, wrong];
`;

const LOAD = `
const missing = ['Button', 'VirtualDataGrid', 'DiagramCanvas', 'layoutDiagram'].filter((name) => !lib[name]);
if (missing.length) throw new Error('missing exports: ' + missing);
const html = renderToString(createElement(lib.ThemeProvider, null, createElement(lib.Button, null, 'Accept')));
if (!html.includes('Accept')) throw new Error('unexpected markup: ' + html);
`;

try {
  if (!existsSync(join(root, 'dist/esm/index.js'))) throw new Error('run "npm run build" first');
  // CodeMirror is optional: the main entry must load without it
  install(modules, { without: ['@codemirror'] });
  mkdirSync(join(modules, 'win95ui'));
  const [{ filename }] = JSON.parse(
    execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', app], {
      cwd: root,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    })
  );
  execFileSync('tar', ['xzf', filename, '-C', 'node_modules/win95ui', '--strip-components=1'], { cwd: app });

  writeFileSync(
    join(app, 'load.mjs'),
    `import { createElement } from 'react';\nimport { renderToString } from 'react-dom/server';\nimport * as lib from 'win95ui';\n${LOAD}`
  );
  writeFileSync(
    join(app, 'load.cjs'),
    `const { createElement } = require('react');\nconst { renderToString } = require('react-dom/server');\nconst lib = require('win95ui');\n${LOAD}`
  );
  await Promise.all([
    run('ESM, without CodeMirror', ['load.mjs']),
    run('CommonJS, without CodeMirror', ['load.cjs']),
  ]);

  symlinkSync(join(root, 'node_modules/@codemirror'), join(modules, '@codemirror'), 'junction');
  for (const file of ['use.ts', 'use.mts', 'use.cts']) writeFileSync(join(app, file), USE);
  const tsc = join(root, 'node_modules/typescript/bin/tsc');
  const check = (name, module, resolution, file) =>
    run(`types, ${name}`, [
      tsc, '--noEmit', '--strict', '--target', 'es2020', '--lib', 'es2020,dom,dom.iterable',
      '--module', module, '--moduleResolution', resolution, file,
    ]);
  await Promise.all([
    run('ESM code-editor', ['--input-type=module', '-e', "import 'win95ui/code-editor'"]),
    run('CommonJS code-editor', ['-e', "require('win95ui/code-editor')"]),
    check('nodenext (ESM)', 'nodenext', 'nodenext', 'use.mts'),
    check('nodenext (CommonJS)', 'nodenext', 'nodenext', 'use.cts'),
    check('bundler', 'esnext', 'bundler', 'use.ts'),
    check('node10', 'commonjs', 'node10', 'use.ts'),
  ]);
} finally {
  rmSync(app, { recursive: true, force: true });
}
