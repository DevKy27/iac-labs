import { assert } from '@othila-academy/lab';
import { tf, init } from '../../shared/terraform.mjs';
import { tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Bonus : protéger les données';
export const explain = 'Pourquoi protéger le volume plutôt que le conteneur de la base ?';
export const instructions = `Facultatif. Un terraform destroy de trop, et les données de la base disparaissent avec leur volume. Ajoute au
volume un bloc lifecycle { prevent_destroy = true }. Vérifie, sans rien détruire :
  terraform plan -destroy      refusé : « Instance cannot be destroyed »
Pour aller plus loin : create_before_destroy sur le répartiteur (qu'apporte-t-il quand sa configuration change ?)
et terraform graph, commenté en quelques lignes dans project/runbooks/GRAPHE.md.
Attention : usine down refuse alors de détruire prod ; retire la protection le jour où tu le voudras vraiment.

À expliquer (npx lab submit dependances bonus-protection) : pourquoi protéger le volume plutôt que le conteneur de la base ?`;

export const checks = avecIndice('dependances', 'bonus-protection', [
  {
    id: 'volume-protege',
    label: 'un plan de destruction est refusé : le volume de la base est protégé',
    run: async () => {
      await init();
      const r = await tf('prod', ['plan', '-destroy', '-input=false', '-no-color', '-lock=false']);
      assert(r.code === 1 && /Instance cannot be destroyed/.test(r.stderr), `Attendu : terraform plan -destroy refusé (prevent_destroy). Constaté : ${r.code === 0 ? 'le plan de destruction passe' : tail(r.stderr)}.`);
    }
  }
]);

export const hints = [
  'Le réglage se place dans la ressource du volume, dans un bloc lifecycle.',
  'lifecycle { prevent_destroy = true } dans resource "docker_volume" "db".',
  'resource "docker_volume" "db" { name = "prod-db-data" ; lifecycle { prevent_destroy = true } } ; puis terraform plan -destroy.'
];

export const points = 10;
