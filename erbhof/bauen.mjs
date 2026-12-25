// Übersetzt src/*.ts, bündelt die benutzten Teile von three.js und legt alles in eine einzige Datei: dist/index.html
import { execSync } from 'node:child_process'; import fs from 'node:fs'; import { buildSync } from 'esbuild'; import { fileURLToPath } from 'node:url';
const hier = fileURLToPath(new URL('.', import.meta.url)), lies = p => fs.readFileSync(hier + p, 'utf8');
const T = await import('three');
execSync('tsc -p .', { cwd: hier, stdio: 'inherit' });
const js = fs.readdirSync(hier + 'src').filter(f => f.endsWith('.ts') && !f.endsWith('.d.ts')).sort().map(f => lies('build/' + f.replace('.ts', '.js'))).join('\n').replace(/"use strict";\n/g, '');
// Dieselben Regeln für den Server, als Modul
const regeln = fs.readdirSync(hier + 'src').filter(f => /^1.*\.ts$/.test(f)).sort().map(f => lies('build/' + f.replace('.ts', '.js'))).join('\n').replace(/"use strict";\n/g, '');
fs.writeFileSync(hier + 'server/regeln.mjs', '// Erzeugt von bauen.mjs aus src/1*.ts. Nicht von Hand ändern.\n' + regeln + '\nexport { neuesSpiel, neuStart, NEUHEITEN, naechsteNeuheit, naechsterBesuch, sperre, offen, neuTage, zielNeu, FOLGEN, TALWOCHEN, TUTORIAL, ladeStand, fuehreAus, standSumme, entpacke, packe, mindestZeit, karte, karteSauber, talBild, talErreicht, talGrenze, nameOk, GRUSS, SAETZE, TUT_ENDE, wocheVon, RittUhr, lageSauber, inSicht, wegOk, pferdAussehen, HUFEISEN_ORTE, hufeisenHeute, fundeHeute, SPRUENGE, TURNIERWIESE, GELAENDE, VORBILDER, parcoursFehler, parcoursSauber, parcoursSchwer, SpurSchreiber, spurPunkte, laufWerten, drehVon, sprungHoehe, absprungGut, parcoursVon, parcoursGleich, STEMPEL, vorgabeZeit, parcoursLaenge, wochenParcours, anKueste, kLinie, kOrt, tideHoehe, wasserstand, tiden, flutNr, strandgutVon, strandgutHier, naechsterZug, STRANDGUT, KSTEIG, TURM_ORT, KU, bogenWeg, parcoursWeg, vorreiterSpur, patenkinder, patenHindernis, istPatin, patenAngebot, patenbriefAus, SCHULARTEN };\n');
if (process.argv.includes('--regeln')) process.exit(0);
const namen = [...new Set([...js.matchAll(/\bTHREE\.(\w+)/g)].map(m => m[1]))].filter(n => n in T).sort();
const drei = buildSync({ stdin: { contents: `export {${namen}} from 'three'`, resolveDir: hier }, bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'inline' }).outputFiles[0].text;
fs.mkdirSync(hier + 'dist', { recursive: true }); fs.writeFileSync(hier + 'build/three.js', drei);
const bett = (n, o, art) => `url(data:${art};base64,${fs.readFileSync(hier + o + n).toString('base64')})`, stil = ['stil.css', 'stil-wesen.css', 'stil-figur.css', 'stil-leute.css', 'stil-schule.css', 'stil-neues.css', 'stil-kueste.css'].map(f => lies('src/' + f).trim()).join('\n').replace(/url\(bild:(\w+)\)/g, (_, n) => bett(n + '.webp', 'src/bilder/', 'image/webp')).replace(/url\(schrift:(\w+)\)/g, (_, n) => bett(n + '.woff2', 'src/schriften/', 'font/woff2'));
const klein = buildSync({ stdin: { contents: js.replace('%SYMBOLE%', JSON.parse(lies('src/bilder/symbole.json')).namen.join()), loader: 'js' }, minifyWhitespace: true, minifySyntax: true, write: false, target: 'es2021' }).outputFiles[0].text;
fs.copyFileSync(hier + 'src/vorschau.jpg', hier + 'dist/vorschau.jpg');
fs.writeFileSync(hier + 'dist/index.html', lies('src/seite.html').replace('/*STIL*/', () => stil).replace('/*DREI*/', () => drei.replace(/<\/script/gi, '<\\/script')).replace('/*SPIEL*/', () => '"use strict";\n' + klein));
console.log('dist/index.html', Math.round(fs.statSync(hier + 'dist/index.html').size / 1024), 'KB, three.js', Math.round(drei.length / 1024), 'KB');
