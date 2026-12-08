import { assert } from '@othila-academy/lab';
import { envPath, requireNoChanges } from '../../shared/terraform.mjs';
import { requirePgBackend, requireStateDb, storedContainers, storedState } from '../../shared/state.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Le state dans un backend partagé';
export const explain = 'Pourquoi la chaîne de connexion à tfstate-db n’est-elle pas écrite dans le bloc backend ?';
export const instructions = `Dans le bloc terraform de ${envPath()} (versions.tf), déclare le backend :
  backend "pg" {
    schema_name = "prod"
  }
La chaîne de connexion n'est pas dans le code : Terraform la lit dans la variable d'environnement PG_CONN_STR,
posée par le devcontainer (echo $PG_CONN_STR). Puis :
  terraform init -migrate-state        réponds yes : Terraform copie ton state local dans tfstate-db
  terraform plan                       aucun changement : c'est la même production, lue ailleurs
Regarde ce qu'il reste sur ton poste : ls -la terraform.tfstate* (on s'en occupe à l'étape suivante).

À expliquer (npx lab submit etat migrer) : pourquoi la chaîne de connexion à tfstate-db n'est-elle pas écrite dans le bloc backend ?`;

export const checks = avecIndice('etat', 'migrer', [
  {
    id: 'state-prod-en-base',
    label: 'le state de prod est dans tfstate-db (schéma prod) et décrit prod-web-1, prod-db et prod-lb',
    run: async () => {
      await requireStateDb();
      const state = await storedState('prod');
      assert(state, 'Attendu : une ligne default dans la table prod.states de tfstate-db. Constaté : aucune. As-tu lancé terraform init -migrate-state (et répondu yes) ?');
      const names = storedContainers(state);
      const missing = ['prod-web-1', 'prod-db', 'prod-lb'].filter((n) => !names.includes(n));
      assert(missing.length === 0, `Attendu : le state de tfstate-db décrit toute la production. Constaté : il y manque ${missing.join(', ')} (il décrit : ${names.join(', ') || 'rien'}). Le state migré était-il le bon ?`);
    }
  },
  {
    id: 'backend-pg',
    label: 'Terraform lit le state de prod dans tfstate-db (backend pg), et plan n’annonce aucun changement',
    run: async () => {
      requirePgBackend('prod');
      await requireNoChanges('prod');
    }
  }
]);

export const hints = [
  'Le backend se déclare dans le bloc terraform { … }, à côté de required_providers. Puis terraform init, avec l’option qui migre.',
  'backend "pg" { schema_name = "prod" } ; la connexion vient de PG_CONN_STR ; terraform init -migrate-state copie le state local.',
  'Dans versions.tf : terraform { …, backend "pg" { schema_name = "prod" } } ; puis terraform init -migrate-state, yes ; puis terraform plan : No changes.'
];

export const points = 40;
