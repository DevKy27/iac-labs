// Éprouver les gardes du projet sans toucher à l'original : une copie jetable du dépôt (scripts/, project/ sans
// .terraform ni state, infra/lb/), dans laquelle un fichier *_override.tf « sabote » le module plateforme.
// Terraform fusionne un fichier d'override dans les ressources existantes : c'est le geste d'un collègue pressé.
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT, run } from './run.mjs';

export const SABOTAGES = {
  // La base publiée sur le poste.
  'base-publiee': `resource "docker_container" "db" {
  ports {
    internal = 5432
    external = 15432
    ip       = "127.0.0.1"
  }
}
`,
  // Les serveurs web retirés du réseau back.
  'web-hors-back': `resource "docker_container" "web" {
  networks_advanced {
    name = docker_network.front.name
  }
}
`
};

export async function withSabotage(name, fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'iac-sabotage-'));
  try {
    const skip = (src) => !/[\\/]\.terraform([\\/]|$)/.test(src) && !/terraform\.tfstate/.test(path.basename(src));
    cpSync(path.join(ROOT, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
    cpSync(path.join(ROOT, 'infra/lb'), path.join(dir, 'infra/lb'), { recursive: true });
    cpSync(path.join(ROOT, 'project'), path.join(dir, 'project'), { recursive: true, filter: skip });
    const mod = path.join(dir, 'project/infra/modules/plateforme');
    mkdirSync(mod, { recursive: true });
    if (name) writeFileSync(path.join(mod, 'zz_sabotage_override.tf'), SABOTAGES[name]);
    return await fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// terraform dans la copie (init sans backend : rien ne touche tfstate-db).
export const tfIn = (dir, args, timeout = 240000) =>
  run('terraform', [`-chdir=${dir}`, ...args], { timeout, env: { TF_IN_AUTOMATION: '1', TF_INPUT: '0' } });

// Un plan du module seul, en mode test : les gardes du module (validations, postconditions) s'y appliquent,
// pas les tests de l'étudiant. Rend { code, out }.
export async function planModule(dir) {
  const project = path.join(dir, 'project');
  rmSync(path.join(project, 'tests'), { recursive: true, force: true });
  mkdirSync(path.join(project, 'garde'), { recursive: true });
  writeFileSync(
    path.join(project, 'garde/garde.tftest.hcl'),
    `variables {
  env         = "citest"
  web_count   = 2
  lb_port     = 18999
  db_password = "lab-citest-password"
}

run "plan_du_module" {
  command = plan
  module {
    source = "./infra/modules/plateforme"
  }
}
`
  );
  const init = await tfIn(project, ['init', '-backend=false', '-input=false', '-no-color', '-test-directory=garde']);
  if (init.code !== 0) return { code: -1, out: init.stderr || init.stdout };
  const r = await tfIn(project, ['test', '-no-color', '-test-directory=garde']);
  return { code: r.code, out: `${r.stdout}\n${r.stderr}` };
}

// usine verify dans la copie. Rend { code, out }.
export async function verifyIn(dir) {
  const r = await run(path.join(dir, 'scripts/usine'), ['verify'], { cwd: dir, timeout: 600000 });
  return { code: r.code, out: `${r.stdout}\n${r.stderr}` };
}
