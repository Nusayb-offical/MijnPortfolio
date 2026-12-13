// The GitHub project keeps its web files at the root. Only public site files
// belong in Cloudflare's static asset directory.
import { accessSync, cpSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const files = [
  'index.html', 'about.html', 'music.html', 'videos.html', 'contact.html',
  'styles.css', 'stage.css', 'galaxy.css', 'script.js', 'stage.js', 'space.js',
  'assets', 'music-gallery'
];

for (const name of files) accessSync(join(root, name));
rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const name of files) {
  cpSync(join(root, name), join(output, name), { recursive: true });
}
console.log('Nusayb static site ready in dist/');
