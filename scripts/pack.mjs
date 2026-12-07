// Turns pkg/ (from ./build.sh) into an npm package tarball for a GitHub release:
// writes pkg/package.json from the root one and runs `npm pack`. Prints the tarball path.
// Consumers depend on the release URL, e.g.
//   "isowasm": "https://github.com/shubhendusaurabh/isowasm/releases/download/v0.1.0/isowasm-0.1.0.tgz"
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, 'pkg');
const files = ['isowasm.js', 'isowasm.d.ts', 'isowasm_bg.wasm', 'isowasm_bg.wasm.d.ts'];
for (const f of files) if (!existsSync(join(pkgDir, f))) throw new Error(`pkg/${f} missing: run ./build.sh first`);

const meta = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const cargoVersion = /^version\s*=\s*"([^"]+)"/m.exec(readFileSync(join(root, 'Cargo.toml'), 'utf8'))[1];
if (cargoVersion !== meta.version) throw new Error(`Cargo.toml ${cargoVersion} != package.json ${meta.version}`);
const tag = process.env.GITHUB_REF_NAME;
if (tag && tag !== `v${meta.version}`) throw new Error(`tag ${tag} != v${meta.version}`);

writeFileSync(join(pkgDir, 'package.json'), JSON.stringify({
  name: meta.name,
  version: meta.version,
  description: meta.description,
  license: meta.license,
  repository: { type: 'git', url: 'git+https://github.com/shubhendusaurabh/isowasm.git' },
  type: 'module',
  main: './isowasm.js',
  types: './isowasm.d.ts',
  exports: {
    '.': { types: './isowasm.d.ts', default: './isowasm.js' },
    './isowasm_bg.wasm': './isowasm_bg.wasm',
    './package.json': './package.json',
  },
  files: [...files, 'LICENSE'],
  sideEffects: false,
}, null, 2) + '\n');
writeFileSync(join(pkgDir, 'LICENSE'), readFileSync(join(root, 'LICENSE')));

const out = execFileSync('npm', ['pack', '--json'], { cwd: pkgDir, encoding: 'utf8' });
console.log(join(pkgDir, JSON.parse(out)[0].filename));
