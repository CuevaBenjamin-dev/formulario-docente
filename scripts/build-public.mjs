import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = join(root, 'dist');
const files = [
  'index.html', 'css/styles.css', 'assets/favicon.svg',
  'js/app.js', 'js/questions.js', 'js/calendar.js', 'js/config.js', 'js/api.js', 'js/validation.js',
];
await rm(output, { recursive: true, force: true });
for (const relative of files) {
  const target = join(output, relative);
  await mkdir(resolve(target, '..'), { recursive: true });
  await cp(join(root, relative), target);
}
const expected = files.slice().sort();
async function walk(dir, prefix = '') {
  const entries = await readdir(dir, { withFileTypes: true });
  const found = [];
  for (const entry of entries) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...await walk(join(dir, entry.name), path));
    else found.push(path);
  }
  return found;
}
const actual = (await walk(output)).sort();
if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('El directorio público contiene archivos no permitidos.');
process.stdout.write(`Publicación preparada: ${actual.length} archivos permitidos.\n`);
