// Übersetzt src/*.ts und legt alles in eine einzige Datei: dist/index.html
import { execSync } from 'node:child_process'; import fs from 'node:fs';
const hier = new URL('.', import.meta.url), lies = p => fs.readFileSync(new URL(p, hier), 'utf8');
execSync('tsc -p .', { cwd: hier, stdio: 'inherit' });
const js = fs.readdirSync(new URL('src', hier)).filter(f => f.endsWith('.ts')).sort().map(f => lies('build/' + f.replace('.ts', '.js'))).join('\n').replace(/"use strict";\n/g, '');
fs.mkdirSync(new URL('dist', hier), { recursive: true });
fs.writeFileSync(new URL('dist/index.html', hier), lies('src/seite.html').replace('/*STIL*/', () => lies('src/stil.css').trim()).replace('/*SPIEL*/', () => '"use strict";\n' + js));
console.log('dist/index.html', Math.round(fs.statSync(new URL('dist/index.html', hier)).size / 1024), 'KB');
