import { assert } from '@othila-academy/lab';
import { storedWorkspaces } from '../../shared/state.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Bonus : les workspaces';
export const explain = 'Qu’est-ce qu’on perd en remplaçant les trois dossiers par des workspaces ?';
export const instructions = `Facultatif. Les workspaces : un seul dossier, un seul code, un state par workspace. Sur une copie, à part :
  project/infra/workspaces/  versions.tf avec backend "pg" { schema_name = "workspaces" },
                             main.tf : module "plateforme" { source = "../modules/plateforme",
                                       env = terraform.workspace, … }
  terraform -chdir=project/infra/workspaces init
  terraform -chdir=project/infra/workspaces workspace new dev
  terraform -chdir=project/infra/workspaces workspace new test
  terraform -chdir=project/infra/workspaces plan        n'applique pas : les noms de dev sont déjà pris
  psql "$PG_CONN_STR" -c "select name from workspaces.states"
Écris en quelques lignes, dans project/runbooks/ENVIRONNEMENTS.md, ce que tu y gagnes et ce que tu y perds.

À expliquer (npx lab submit environnements bonus-workspaces) : qu'est-ce qu'on perd en remplaçant les trois dossiers par des workspaces ?`;

export const checks = avecIndice('environnements', 'bonus-workspaces', [
  {
    id: 'workspaces-en-base',
    label: 'le schéma workspaces de tfstate-db a une ligne par workspace : dev et test',
    run: async () => {
      const names = await storedWorkspaces('workspaces');
      const missing = ['dev', 'test'].filter((n) => !names.includes(n));
      assert(missing.length === 0, `Attendu : les workspaces dev et test dans workspaces.states. Constaté : ${names.join(', ') || 'aucun'}.`);
    }
  }
]);

export const hints = [
  'Un workspace est une ligne de plus dans la table states du schéma.',
  'terraform workspace new dev crée la ligne dev ; terraform.workspace vaut le nom du workspace courant.',
  'Dans project/infra/workspaces/ : versions.tf (provider, backend "pg" { schema_name = "workspaces" }), main.tf (module, env = terraform.workspace) ; init ; workspace new dev ; workspace new test.'
];

export const points = 10;
