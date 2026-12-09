// Le state partagé, à partir du lab etat : la base tfstate-db, interrogée en SQL. Un schéma par environnement
// (backend "pg" { schema_name = "<env>" }), une table states, une ligne par workspace (« default »).
// Et ce que terraform init laisse dans le dossier d'un environnement : le backend choisi, les modules installés.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { ROOT, run } from './run.mjs';
import { envDir, envPath } from './terraform.mjs';

export const PG = process.env.PG_CONN_STR || 'postgres://tfstate:lab-tfstate-password@tfstate-db:5432/tfstate?sslmode=disable';
const NAME = /^[a-z][a-z0-9_]*$/;

export const sql = (query) => run('psql', [PG, '-At', '-v', 'ON_ERROR_STOP=1', '-c', query], { timeout: 10000 });

export async function stateDbUp() {
  const r = await sql('select 1');
  return r.code === 0 && r.stdout.trim() === '1';
}

export async function requireStateDb() {
  assert(await stateDbUp(), 'Attendu : tfstate-db répond (psql "$PG_CONN_STR" -c "select 1"). Constaté : aucune réponse. Lance usine up state.');
}

// Le state d'un environnement tel que tfstate-db le garde, décodé ; null s'il n'y est pas.
export async function storedState(schema, workspace = 'default') {
  if (!NAME.test(schema) || !NAME.test(workspace)) return null;
  const r = await sql(`select data from "${schema}".states where name = '${workspace}'`);
  if (r.code !== 0 || !r.stdout.trim()) return null;
  try {
    return JSON.parse(r.stdout);
  } catch {
    return null;
  }
}

// Les workspaces d'un schéma (les lignes de sa table states).
export async function storedWorkspaces(schema) {
  if (!NAME.test(schema)) return [];
  const r = await sql(`select name from "${schema}".states order by name`);
  return r.code === 0 ? r.stdout.split('\n').filter(Boolean) : [];
}

// Les noms des conteneurs que décrit un state brut (format du fichier, ou de la colonne data).
export const storedContainers = (state) =>
  (state?.resources ?? [])
    .filter((r) => r.mode === 'managed' && r.type === 'docker_container')
    .flatMap((r) => r.instances.map((i) => i.attributes?.name))
    .filter(Boolean);

// Le backend retenu par terraform init dans le dossier (« local » s'il n'y en a pas).
export function backendType(env = 'prod') {
  const file = path.join(envDir(env), '.terraform/terraform.tfstate');
  if (!existsSync(file)) return 'local';
  try {
    return JSON.parse(readFileSync(file, 'utf8')).backend?.type ?? 'local';
  } catch {
    return 'local';
  }
}

export function requirePgBackend(env = 'prod') {
  const type = backendType(env);
  assert(type === 'pg', `Attendu : ${envPath(env)} initialisé sur le backend pg (tfstate-db). Constaté : backend ${type}. Ajoute backend "pg" { schema_name = "${env}" } dans le bloc terraform, puis terraform init -migrate-state.`);
}

// Les fichiers de state laissés dans le dossier de l'environnement.
export const localStateFiles = (env = 'prod') =>
  existsSync(envDir(env)) ? readdirSync(envDir(env)).filter((f) => /^terraform\.tfstate/.test(f)) : [];

// Les modules qu'appelle l'environnement, d'après terraform init : [{ key, dir }] (dir relatif au dépôt).
export function modulesOf(env) {
  const file = path.join(envDir(env), '.terraform/modules/modules.json');
  if (!existsSync(file)) return [];
  try {
    return (JSON.parse(readFileSync(file, 'utf8')).Modules ?? [])
      .filter((m) => m.Key)
      .map((m) => ({ key: m.Key, dir: path.relative(ROOT, path.resolve(envDir(env), m.Dir)) }));
  } catch {
    return [];
  }
}
