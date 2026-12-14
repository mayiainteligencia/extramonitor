// Publica SOLO ensayo-resultado.md en la rama `ensayos-gid`. No cambia de rama, no usa el índice de trabajo
// y no puede subir ningún otro archivo. El repositorio es público: el resumen contiene solo datos de muestra.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..');
const ARCHIVO = join(RAIZ, 'ensayo-resultado.md');
const RAMA = 'ensayos-gid';
const tmp = mkdtempSync(join(tmpdir(), 'ensayo-'));
const env = {
  ...process.env, GIT_INDEX_FILE: join(tmp, 'index'), GIT_TERMINAL_PROMPT: '0',
  // Identidad fija: no expone el correo de quien usa la PC.
  GIT_AUTHOR_NAME: 'Ensayo GID', GIT_AUTHOR_EMAIL: 'ensayo@localhost', GIT_COMMITTER_NAME: 'Ensayo GID', GIT_COMMITTER_EMAIL: 'ensayo@localhost',
};
const git = (...args) => execFileSync('git', args, { cwd: RAIZ, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

try {
  if (!existsSync(ARCHIVO)) throw new Error('No hay resultado. Corre primero "npm run ensayo".');
  const remoto = git('ls-remote', 'origin', `refs/heads/${RAMA}`).split(/\s/)[0];
  if (remoto) git('fetch', '--quiet', 'origin', `refs/heads/${RAMA}`);
  const blob = git('hash-object', '-w', '--no-filters', ARCHIVO);
  git('read-tree', '--empty');
  git('update-index', '--add', '--cacheinfo', `100644,${blob},ensayo-resultado.md`);
  const arbol = git('write-tree');
  const commit = git('commit-tree', arbol, ...(remoto ? ['-p', remoto] : []), '-m', `test(gid): resultado del ensayo ${new Date().toISOString().slice(0, 16)}Z`);
  git('push', 'origin', `${commit}:refs/heads/${RAMA}`);
  console.log(`Publicado en la rama ${RAMA}: ${commit.slice(0, 7)}`);
} catch (e) {
  console.error(`No se publicó: ${String(e.stderr || e.message).trim()}`);
  process.exitCode = 1;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
