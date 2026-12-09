import { existsSync } from 'node:fs';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { containersIn, envDir, envPath, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { requireRunning, waitingPage } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Détruire, puis recommencer';
export const explain = 'Qu’est-ce qui permet de détruire la production sans crainte, et qu’est-ce qui serait perdu malgré tout ?';
export const instructions = `Le code suffit-il à refaire la production ? Détruis tout, puis recrée. Un piège d'abord : le devcontainer
est rattaché à prod-front (usine attach), et Docker refuse de supprimer un réseau encore utilisé. Un terraform
destroy seul échouerait sur le réseau, après avoir détruit le serveur. usine down prod détache le devcontainer,
puis lance terraform destroy dans ce dossier :
  usine down prod        lis ce qu'il détruit : le symbole - veut dire « détruire »
  docker ps -a           plus rien de prod
  terraform apply
  usine attach                     usine down a détaché le devcontainer : rattache-le au nouveau prod-front
  curl http://prod-web-1:8080/     même page, même nom
Terraform garde la version précédente du state dans terraform.tfstate.backup : après destroy puis apply, elle
est vide. Relance le script du prestataire, par curiosité : que dit-il maintenant ? Puis nettoie ce qu'il a
éventuellement créé, et vérifie que terraform plan ne voit rien à faire.

À expliquer (npx lab submit premier-plan recommencer) : qu'est-ce qui permet de détruire la production sans crainte, et qu'est-ce qui serait perdu malgré tout ?`;

export const checks = avecIndice('premier-plan', 'recommencer', [
  {
    id: 'recree-depuis-rien',
    label: 'le dernier apply est parti d’un state vide (destroy, puis apply) et prod-web-1 répond',
    run: async () => {
      const backup = path.join(envDir(), 'terraform.tfstate.backup');
      assert(existsSync(backup), `Attendu : ${envPath()}terraform.tfstate.backup, laissé par l'apply qui suit un destroy. Constaté : absent. usine down prod, puis terraform apply.`);
      const before = await resources('prod', 'terraform.tfstate.backup');
      assert(before.length === 0, `Attendu : avant le dernier apply, un state vide (tout détruit). Constaté : ${before.length} ressource(s) dans la version précédente. usine down prod, puis terraform apply.`);
      assert(containersIn(await resources()).includes('prod-web-1'), 'Attendu : prod-web-1 recréé. Constaté : absent du state. terraform apply.');
      await requireRunning('prod-web-1');
      await waitingPage('prod-web-1');
    }
  },
  {
    id: 'plan-sans-ecart-apres',
    label: "après la reconstruction, terraform plan n'annonce aucun changement",
    run: async () => requireNoChanges()
  }
]);

export const hints = [
  'Quelles sont les deux commandes, dans quel ordre ? La première détruit tout ce que le state connaît.',
  'usine down prod (il détache le devcontainer, puis lance terraform destroy), puis terraform apply : terraform.tfstate.backup garde alors le state vide d’avant l’apply.',
  'usine down prod ; cd project/infra/envs/prod ; terraform apply (yes) ; terraform plan -detailed-exitcode ; echo $? rend 0.'
];

export const points = 40;
