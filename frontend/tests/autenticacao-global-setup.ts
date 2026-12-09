import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export default function preparar() {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'test/helpers/autenticacao-ui.ts'], { cwd: fileURLToPath(new URL('../../backend/', import.meta.url)), env: process.env, encoding: 'utf8' });
  if (r.status !== 0) throw Error(r.stdout + r.stderr);
}
