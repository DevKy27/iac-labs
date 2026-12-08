import { assert } from '@othila-academy/lab';
import { tail } from '../../shared/run.mjs';
import { planModule, withSabotage } from '../../shared/sabotage.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Un garde-fou : la base n’est jamais publiée';
export const explain = 'Une validation de variable n’aurait pas suffi ici : pourquoi ?';
export const instructions = `Aucune variable ne publie la base : le risque, c'est un collègue qui ajoute un bloc ports à prod-db « pour
déboguer ». Une règle qui porte sur une ressource s'écrit dans son bloc lifecycle. Dans le module (base.tf),
resource "docker_container" "db" :
  lifecycle {
    postcondition {
      condition     = length(self.ports) == 0
      error_message = "…"
    }
  }
self désigne la ressource elle-même. Une postcondition est vérifiée dès le plan quand la valeur est connue.
Essaie : ajoute à prod-db un bloc ports { internal = 5432, external = 15432, ip = "127.0.0.1" }, puis
terraform -chdir=project/infra/envs/dev plan : refusé. Retire le bloc ports.
Le check fait la même chose, sur une copie de ton projet.

À expliquer (npx lab submit controle garde-fou) : une validation de variable n'aurait pas suffi ici : pourquoi ?`;

export const checks = avecIndice('controle', 'garde-fou', [
  {
    id: 'base-publiee-refusee',
    label: 'sur une copie du projet où la base publie un port, le plan du module est refusé',
    run: async () => {
      const clean = await withSabotage(null, planModule);
      assert(clean.code === 0, `Attendu : le plan du module passe sur ton projet tel quel. Constaté : ${tail(clean.out, 6)}`);
      const broken = await withSabotage('base-publiee', planModule);
      assert(broken.code !== 0 && /condition failed|postcondition|precondition/i.test(broken.out), `Attendu : un plan refusé quand prod-db publie un port. Constaté : ${broken.code === 0 ? 'le plan passe, base publiée' : tail(broken.out, 6)}.`);
    }
  }
]);

export const hints = [
  'La règle porte sur la ressource db elle-même, pas sur une variable : elle va dans son bloc lifecycle.',
  'lifecycle { postcondition { condition = length(self.ports) == 0, error_message = "…" } } dans resource "docker_container" "db".',
  'Dans modules/plateforme/base.tf, à la fin de resource "docker_container" "db" : lifecycle { postcondition { condition = length(self.ports) == 0 ; error_message = "La base ne doit publier aucun port." } }.'
];

export const points = 30;
