// Les serveurs du cours vus d'un check, depuis le devcontainer : on les joint par leur nom, sur leur réseau front.
import { assert } from '@othila-academy/lab';
import { get, seen } from './http.mjs';
import { ROOT, run, tail } from './run.mjs';
import { inspect, requireDocker } from './docker.mjs';
import { ssh } from './ssh.mjs';

// Rattache le devcontainer aux réseaux *-front existants (usine attach), une fois par processus. Silencieux.
let attached = false;
export async function attach() {
  if (attached) return;
  await run(`${ROOT}scripts/usine`, ['attach'], { timeout: 20000 });
  attached = true;
}

// Le conteneur tourne-t-il ? Un seul message, le même pour tous les checks, quand il est absent ou arrêté.
export async function requireRunning(name, remedy = 'terraform apply (ou usine rebuild)') {
  await requireDocker();
  const info = await inspect(name);
  assert(info?.State?.Running, `Attendu : ${name} démarré. Constaté : ${info ? info.State.Status : 'absent'}. Lance ${remedy}, puis relance le check.`);
  return info;
}

export const networksOf = (info) => Object.keys(info?.NetworkSettings?.Networks ?? {}).sort();

// La page d'attente d'un serveur nu : « <nom> : serveur nu… ». Renvoie le texte.
export async function waitingPage(name) {
  await attach();
  const r = await get(`http://${name}:8080/`);
  assert(r.ok && r.body.startsWith(`${name} `), `Attendu : ${name} répond sur http://${name}:8080/ par sa page d'attente. Constaté : ${r.ok ? r.body.split('\n')[0].slice(0, 120) : seen(r)}.`);
  return r.body;
}

// Une session SSH sur le serveur, utilisateur deploy, clé de lab : hostname doit rendre son nom.
export async function sshHostname(name) {
  await attach();
  const { code, stdout, stderr } = await ssh(name, 'hostname');
  assert(code === 0 && stdout.trim() === name, `Attendu : une session SSH deploy@${name} qui répond ${name}. Constaté : ${tail(stderr || stdout) || `code ${code}`}. As-tu donné hostname = le nom du conteneur ?`);
}

// Le serveur posé à la main par le prestataire se reconnaît à son mot de passe passé en variable d'environnement.
export async function prestataireServers() {
  const { stdout } = await run('docker', ['ps', '-aq', '--filter', 'name=^prod-web-']);
  const found = [];
  for (const id of stdout.split('\n').filter(Boolean)) {
    const info = await inspect(id);
    if ((info?.Config?.Env ?? []).some((e) => e.startsWith('DB_PASSWORD='))) found.push(info.Name.replace(/^\//, ''));
  }
  return found;
}

// La page d'attente : « <serveur> : serveur nu… », puis la bannière si le fichier existe.
export async function banner(env) {
  await attach();
  const r = await get(`http://${env}-lb/`);
  assert(r.ok, `Attendu : ${env}-lb répond. Constaté : ${seen(r)}. usine attach, puis relance.`);
  return r.body.split('\n').slice(1).join('\n').trim();
}
