// Sube dist/ a la rama gh-pages sin tocar la rama ni los archivos de trabajo.
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const gitDir = resolve('.git');
const indice = resolve(gitDir, 'indice-pages');
const git = (args, opciones = {}) => execFileSync('git', args, { encoding: 'utf8', ...opciones }).trim();

writeFileSync('dist/.nojekyll', '');
rmSync(indice, { force: true });

const env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: resolve('dist'), GIT_INDEX_FILE: indice };
git(['add', '-A', '.'], { cwd: 'dist', env });
const arbol = git(['write-tree'], { env });
rmSync(indice, { force: true });

let padre = [];
if (git(['ls-remote', '--heads', 'origin', 'gh-pages'])) {
  git(['fetch', 'origin', 'gh-pages']);
  padre = ['-p', git(['rev-parse', 'FETCH_HEAD'])];
}
const commit = git(['commit-tree', arbol, ...padre, '-m', `Publicar ${git(['rev-parse', '--short', 'HEAD'])}`]);
git(['push', 'origin', `${commit}:refs/heads/gh-pages`]);
console.log('Publicado. GitHub Pages tarda cerca de un minuto en actualizar.');
