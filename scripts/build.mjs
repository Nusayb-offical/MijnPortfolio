// The GitHub project keeps its web files at the root. Only public site files
// belong in Cloudflare's static asset directory.
import { accessSync, cpSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const files = [
  'index.html', 'about.html', 'music.html', 'videos.html', 'contact.html',
  'styles.css', 'stage.css', 'galaxy.css', 'script.js', 'stage.js', 'space.js',
  'assets', 'music-gallery', '_headers'
];

const privateMedia = /\.(mp3|wav|wave|flac|aiff?|m4a|pcm|aac|ogg|opus|m3u8|ts|pem|key|env)$/i;
for (const dir of ['music-gallery','assets']) {
  for (const path of readdirSync(join(root,dir), {recursive:true})) {
    if(privateMedia.test(path)) throw Error('Remove private media before publishing: '+path);
  }
}
for (const name of files) accessSync(join(root, name));
rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const name of files) {
  cpSync(join(root, name), join(output, name), { recursive: true });
}
try {
  await import('./verify-previews.mjs');
} catch (error) {
  rmSync(output, { recursive: true, force: true });
  throw error;
}
console.log('Nusayb static site ready in dist/');
