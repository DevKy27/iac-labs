// Terraform vu d'un check : on interroge l'outil (plan, show -json, output -json, state list), jamais le texte des
// fichiers. Un dossier par environnement : project/infra/envs/<env>/ (prod jusqu'au lab etat).
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { ROOT, run, tail } from './run.mjs';

export const envDir = (env = 'prod') => path.join(ROOT, 'project/infra/envs', env);
export const envPath = (env = 'prod') => `project/infra/envs/${env}/`;

export const tf = (env, args, timeout = 180000) =>
  run('terraform', [`-chdir=${envDir(env)}`, ...args], { timeout, env: { TF_IN_AUTOMATION: '1', TF_INPUT: '0' } });

export function hasCode(env = 'prod') {
  const dir = envDir(env);
  return existsSync(dir) && readdirSync(dir).some((f) => f.endsWith('.tf'));
}

export function requireCode(env = 'prod') {
  assert(hasCode(env), `Attendu : du code Terraform (*.tf) dans ${envPath(env)}. Constaté : aucun fichier .tf.`);
}

// terraform init (le provider vient du miroir local de l'environnement : aucun réseau), une fois par processus.
const initialized = new Set();
export async function init(env = 'prod') {
  if (initialized.has(env)) return;
  requireCode(env);
  const { code, stdout, stderr } = await tf(env, ['init', '-input=false', '-no-color']);
  assert(code === 0, `Attendu : terraform init réussit dans ${envPath(env)}. Constaté : ${tail(stderr || stdout)}`);
  initialized.add(env);
}

// terraform plan -detailed-exitcode : 0 rien à faire, 2 des changements, 1 une erreur.
export async function plan(env = 'prod', extra = []) {
  await init(env);
  const result = await tf(env, ['plan', '-input=false', '-no-color', '-lock=false', '-detailed-exitcode', ...extra]);
  return { ...result, summary: /(Plan: [^\n]*|No changes\.)/.exec(result.stdout)?.[0] ?? tail(result.stderr || result.stdout) };
}

export async function requireNoChanges(env = 'prod') {
  const result = await plan(env);
  assert(result.code !== 1, `Attendu : un plan sans erreur dans ${envPath(env)}. Constaté : ${result.summary}`);
  if (result.code === 2 && !/Plan: /.test(result.stdout) && /Changes to Outputs/.test(result.stdout)) {
    assert(false, `Attendu : terraform plan n'annonce aucun changement (code 0). Constaté : seules des sorties changent dans ${envPath(env)} (une adresse lue avant que le serveur soit prêt). Relance terraform apply : il ne fait que les enregistrer.`);
  }
  assert(result.code === 0, `Attendu : terraform plan n'annonce aucun changement (code 0). Constaté : ${result.summary}. As-tu lancé terraform apply après ta dernière modification ?`);
}

// Les changements qu'annoncerait un plan (avec des options en plus, par exemple -var) : [{ address, type, actions }].
export async function plannedChanges(env = 'prod', extra = []) {
  await init(env);
  const file = `.check-${process.pid}.tfplan`;
  const result = await tf(env, ['plan', '-input=false', '-no-color', '-lock=false', `-out=${file}`, ...extra]);
  if (result.code !== 0) return { error: tail(result.stderr || result.stdout), changes: [] };
  const shown = await tf(env, ['show', '-json', file]);
  await run('rm', ['-f', path.join(envDir(env), file)]);
  const json = JSON.parse(shown.stdout || '{}');
  const changes = (json.resource_changes ?? [])
    .filter((c) => !(c.change.actions.length === 1 && ['no-op', 'read'].includes(c.change.actions[0])))
    .map((c) => ({ address: c.address, type: c.type, actions: c.change.actions }));
  return { changes };
}

// Les ressources du state : terraform state list.
export async function stateList(env = 'prod') {
  await init(env);
  const { code, stdout } = await tf(env, ['state', 'list']);
  return code === 0 ? stdout.split('\n').filter(Boolean) : [];
}

// Les sorties : terraform output -json, décodé ({} sans state).
export async function outputs(env = 'prod') {
  await init(env);
  const { code, stdout } = await tf(env, ['output', '-json']);
  return code === 0 ? JSON.parse(stdout || '{}') : {};
}

// Les ressources gérées d'un state (terraform show -json [fichier]) : [{ address, type, name, values }], modules compris.
export async function resources(env = 'prod', file) {
  await init(env);
  const { code, stdout } = await tf(env, ['show', '-json', ...(file ? [file] : [])]);
  if (code !== 0) return [];
  const json = JSON.parse(stdout || '{}');
  const out = [];
  const walk = (mod) => {
    for (const r of mod?.resources ?? []) if (r.mode === 'managed') out.push(r);
    for (const child of mod?.child_modules ?? []) walk(child);
  };
  walk(json.values?.root_module);
  return out;
}

export const containersIn = (list) => list.filter((r) => r.type === 'docker_container').map((r) => r.values.name);
