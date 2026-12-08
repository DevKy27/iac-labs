// Ansible vu d'un check : depuis project/ansible/, avec son ansible.cfg désigné par ANSIBLE_CONFIG (un dossier
// ouvert en écriture à tous ferait ignorer le fichier). On interroge l'outil (ansible-inventory, ansible-playbook et
// son récapitulatif, ansible-lint), jamais le texte des fichiers.
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { ROOT, run, tail } from './run.mjs';
import { attach } from './serveurs.mjs';

export const ANSIBLE = path.join(ROOT, 'project/ansible');
const env = () => ({
  ANSIBLE_CONFIG: path.join(ANSIBLE, 'ansible.cfg'),
  ANSIBLE_NOCOLOR: '1',
  ANSIBLE_FORCE_COLOR: '0',
  ANSIBLE_DEPRECATION_WARNINGS: '0',
  PYTHONWARNINGS: 'ignore'
});

export const ansible = (cmd, args, timeout = 60000) => run(cmd, args, { cwd: ANSIBLE, env: env(), timeout });

// Le squelette du lab ansible est copié ? Sinon, le geste qui le copie.
export function requireAnsible() {
  assert(
    existsSync(path.join(ANSIBLE, 'ansible.cfg')),
    'Attendu : project/ansible/ (ansible.cfg, inventory/). Constaté : absent. Copie le squelette : cp -r .othila-lab/labs/ansible/squelette project/ansible'
  );
}

export function requireFile(relative, remedy = '') {
  requireAnsible();
  assert(existsSync(path.join(ANSIBLE, relative)), `Attendu : project/ansible/${relative}. Constaté : absent.${remedy ? ` ${remedy}` : ''}`);
}

// L'inventaire tel qu'Ansible le comprend (ansible-inventory --list), avec les variables de group_vars/.
export async function inventory(args = []) {
  requireAnsible();
  const { code, stdout, stderr } = await ansible('ansible-inventory', ['--list', '--playbook-dir', '.', ...args]);
  assert(code === 0, `Attendu : un inventaire lisible (ansible-inventory --graph). Constaté : ${tail(stderr || stdout)}`);
  return JSON.parse(stdout);
}

// Les machines d'un groupe, enfants compris.
export function hostsOf(inv, group, seen = new Set()) {
  if (seen.has(group) || !inv[group]) return [];
  seen.add(group);
  const own = inv[group].hosts ?? [];
  const children = (inv[group].children ?? []).flatMap((child) => hostsOf(inv, child, seen));
  return [...new Set([...own, ...children])].sort();
}

// Les variables d'une machine, après group_vars (ansible-inventory --host), sans les évaluer.
export async function hostVars(host) {
  requireAnsible();
  const { code, stdout, stderr } = await ansible('ansible-inventory', ['--host', host, '--playbook-dir', '.']);
  assert(code === 0, `Attendu : les variables de ${host}. Constaté : ${tail(stderr || stdout)}`);
  return JSON.parse(stdout);
}

// La valeur d'une variable pour chaque machine d'un groupe, évaluée par Ansible (module debug, sans connexion).
export async function resolvedVar(group, name) {
  requireAnsible();
  const { code, stdout, stderr } = await ansible('ansible', [group, '-m', 'ansible.builtin.debug', '-a', `var=${name}`, '--playbook-dir', '.'], 60000);
  assert(code === 0, `Attendu : Ansible évalue ${name} pour ${group}. Constaté : ${tail(stderr || stdout)}`);
  const values = {};
  for (const m of stdout.matchAll(/^(\S+) \| SUCCESS => (\{[\s\S]*?\n\})/gm)) values[m[1]] = JSON.parse(m[2])[name];
  return values;
}

// Les sources d'inventaire écrites à la main (tout sauf les scripts exécutables) ne nomment aucune machine.
export async function handWrittenHosts() {
  requireFile('inventory', 'ansible.cfg doit dire inventory = inventory.');
  const dir = path.join(ANSIBLE, 'inventory');
  const copy = mkdtempSync(path.join(tmpdir(), 'inventaire-'));
  try {
    for (const name of readdirSync(dir)) {
      const file = path.join(dir, name);
      if (statSync(file).isFile() && !(statSync(file).mode & 0o111)) cpSync(file, path.join(copy, name));
    }
    const { code, stdout, stderr } = await ansible('ansible-inventory', ['--list', '-i', copy]);
    assert(code === 0, `Attendu : des fichiers d'inventaire lisibles. Constaté : ${tail(stderr || stdout)}`);
    return Object.keys(JSON.parse(stdout)._meta?.hostvars ?? {});
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

// Le récapitulatif d'un passage (PLAY RECAP), par machine, et la première tâche en échec.
export function recapOf(stdout) {
  const recap = {};
  for (const m of stdout.matchAll(/^(\S+)\s+:\s+ok=(\d+)\s+changed=(\d+)\s+unreachable=(\d+)\s+failed=(\d+)/gm)) {
    recap[m[1]] = { ok: +m[2], changed: +m[3], unreachable: +m[4], failed: +m[5] };
  }
  let task = null;
  let failure = null;
  for (const line of stdout.split('\n')) {
    const t = line.match(/^(?:TASK|RUNNING HANDLER) \[(.+?)\]/);
    if (t) task = t[1];
    if (!failure && /^(fatal|failed): \[/.test(line)) failure = `tâche « ${task} » : ${line.slice(0, 220)}`;
    if (!failure && /^ERROR!|^\[ERROR\]/.test(line)) failure = line.slice(0, 220);
  }
  return { recap, failure };
}

// Les tâches « changed » d'un passage : « tâche (machine) ».
export function changedTasks(stdout) {
  const out = [];
  let task = null;
  for (const line of stdout.split('\n')) {
    const t = line.match(/^(?:TASK|RUNNING HANDLER) \[(.+?)\]/);
    if (t) task = t[1];
    const c = line.match(/^changed: \[([^\]]+)\]/);
    if (c) out.push(`${task} (${c[1]})`);
  }
  return out;
}

// Lance un playbook de l'étudiant (exception admise : SPEC §6.2), 300 s au plus.
export async function playbook(file, args = [], timeout = 300000) {
  requireFile(file);
  await attach();
  const result = await ansible('ansible-playbook', [file, ...args], timeout);
  const { recap, failure } = recapOf(result.stdout);
  const why = result.timedOut
    ? `toujours en cours après ${timeout / 1000} s`
    : failure ?? (tail(result.stderr || result.stdout, 3) || `code ${result.code}`);
  return { ...result, recap, failure, why };
}

// Un passage sans erreur, puis aucun changement nulle part.
export async function requireZeroChange(file, args = [], minHosts = 1) {
  const r = await playbook(file, args);
  assert(
    r.code === 0,
    `Attendu : un passage de ${file} sans erreur. Constaté : ${r.why}. ansible-playbook ${file} --syntax-check, puis ansible-lint ${file}, disent où est la faute de forme.`
  );
  const hosts = Object.entries(r.recap);
  assert(hosts.length >= minHosts, `Attendu : au moins ${minHosts} machine(s) dans le récapitulatif. Constaté : ${hosts.map(([h]) => h).join(', ') || 'aucune'}.`);
  const changed = hosts.filter(([, s]) => s.changed > 0);
  assert(
    changed.length === 0,
    `Attendu : changed=0 partout au second passage. Constaté : ${changed.map(([h, s]) => `${h} changed=${s.changed}`).join(', ')} ; tâches : ${changedTasks(r.stdout).slice(0, 4).join(', ')}.`
  );
  return r;
}

// ansible-lint, profil minimal, sur un fichier (ou tout project/ansible/).
export async function requireLint(target, profile = 'min') {
  requireAnsible();
  const { code, stdout, stderr } = await ansible('ansible-lint', ['--profile', profile, '--nocolor', '--offline', ...(target ? [target] : [])], 180000);
  assert(code === 0, `Attendu : ansible-lint --profile ${profile} sans échec. Constaté : ${tail(stdout || stderr, 4)}`);
}

// Un passage où un groupe reçoit une variable de plus, par une source d'inventaire temporaire (group_vars à côté).
// Sert à observer ce qu'un changement de variable déclenche, sans toucher aux fichiers de l'étudiant.
export async function playbookWithGroupVar(file, group, vars, args = []) {
  const dir = mkdtempSync(path.join(tmpdir(), 'variante-'));
  try {
    writeFileSync(path.join(dir, 'vide.yml'), 'all: {}\n');
    mkdirSync(path.join(dir, 'group_vars'));
    writeFileSync(path.join(dir, 'group_vars', `${group}.yml`), Object.entries(vars).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n') + '\n');
    return await playbook(file, ['-i', 'inventory', '-i', dir, ...args]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Le commit déployé : le dernier qui a touché app/ (comme le playbook de déploiement).
export async function appCommit() {
  const { stdout } = await run('git', ['log', '-1', '--format=%H', '--', 'app']);
  return stdout.trim();
}

// Les machines pour lesquelles un handler a agi (« RUNNING HANDLER », puis « changed: [machine] »).
export function handlerHosts(stdout) {
  const hosts = new Set();
  let inHandler = false;
  for (const line of stdout.split('\n')) {
    if (/^(TASK|PLAY|RUNNING HANDLER) \[/.test(line)) inHandler = line.startsWith('RUNNING HANDLER');
    const c = line.match(/^changed: \[([^\]]+)\]/);
    if (inHandler && c) hosts.add(c[1]);
  }
  return [...hosts].sort();
}
