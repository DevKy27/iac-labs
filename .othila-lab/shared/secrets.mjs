// Les secrets vus d'un check : ce que les serveurs utilisent vraiment (leur fichier d'environnement), ce que la base
// accepte (une connexion par le réseau back, comme l'application), ce que Git garderait (git grep).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { dockerExec, inspect } from './docker.mjs';
import { ROOT, run, tail } from './run.mjs';

export const ANCIENS = { dev: 'lab-dev-password', test: 'lab-test-password', prod: 'lab-prod-password' };

// Le mot de passe de la base que l'application d'un serveur utilise, lu dans son fichier d'environnement.
export async function deployedPassword(server) {
  const r = await dockerExec(server, ['sh', '-c', '. /etc/reservations/reservations.env && printf %s "$DB_PASSWORD"']);
  assert(r.code === 0 && r.stdout, `Attendu : un fichier d'environnement sur ${server}. Constaté : ${tail(r.stderr) || 'absent ou sans DB_PASSWORD'}. ansible-playbook site.yml.`);
  return r.stdout;
}

// La base d'un environnement accepte-t-elle ce mot de passe ? Une connexion par le réseau back, depuis un conteneur
// jetable de la même image (en local, la base fait confiance sans mot de passe : il faut passer par le réseau).
export async function login(env, password) {
  const db = await inspect(`${env}-db`);
  assert(db?.State?.Running, `Attendu : ${env}-db démarré. Constaté : ${db ? db.State.Status : 'absent'}. terraform -chdir=project/infra/envs/${env} apply.`);
  const r = await run(
    'docker',
    ['run', '--rm', '--network', `${env}-back`, '-e', `PGPASSWORD=${password}`, db.Config.Image, 'psql', '-h', `${env}-db`, '-U', 'reservations', '-d', 'reservations', '-Atc', 'select 1'],
    { timeout: 20000 }
  );
  if (r.code === 0) return 'accepte';
  if (/password authentication failed/.test(r.stderr)) return 'refuse';
  return `injoignable (${tail(r.stderr, 1)})`;
}

// Les fichiers de project/ que Git suivrait (suivis, ou nouveaux et non ignorés) et qui contiennent ce texte.
export async function trackedFilesWith(text) {
  const { code, stdout } = await run('git', ['grep', '--untracked', '-F', '-l', '-e', text, '--', 'project/']);
  return code === 0 ? stdout.split('\n').filter(Boolean) : [];
}

// Les fichiers chiffrés par Ansible Vault sous project/ansible/ (suivis ou nouveaux).
export async function vaultFiles() {
  const { stdout } = await run('git', ['grep', '--untracked', '-l', '-e', '^\\$ANSIBLE_VAULT;', '--', 'project/ansible/']);
  return stdout.split('\n').filter(Boolean);
}

// Les sections (titres de niveau 2 ou 3) d'un runbook.
export function sections(relative) {
  const file = path.join(ROOT, relative);
  if (!existsSync(file)) return null;
  return [...readFileSync(file, 'utf8').matchAll(/^#{2,3}\s+(.+?)\s*$/gm)].map((m) => m[1].toLowerCase());
}
