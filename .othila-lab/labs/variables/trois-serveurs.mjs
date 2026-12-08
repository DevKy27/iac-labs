import { assert } from '@othila-academy/lab';
import { plannedChanges } from '../../shared/terraform.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Prévoir un troisième serveur';
export const explain = 'Comment sais-tu, sans rien appliquer, qu’un troisième serveur ne touchera pas aux deux premiers ?';
export const instructions = `Avant de changer la production, on prévoit. Sans modifier terraform.tfvars :
  terraform plan -var web_count=3
Lis le plan : combien de créations, de modifications, de destructions ? -var l'emporte sur terraform.tfvars, le
temps de cette commande. N'applique pas : la production reste à deux serveurs.
Puis, pour comprendre for_each : terraform state list. Comment s'appellent les serveurs dans le state ?

À expliquer (npx lab submit variables trois-serveurs) : comment sais-tu, sans rien appliquer, qu'un troisième serveur ne touchera pas aux deux premiers ?`;

export const checks = avecIndice('variables', 'trois-serveurs', [
  {
    id: 'plan-trois',
    label: 'un plan avec web_count=3 annonce exactement un ajout (prod-web-3) et aucune destruction',
    run: async () => {
      const { error, changes } = await plannedChanges('prod', ['-var', 'web_count=3']);
      assert(!error, `Attendu : terraform plan -var web_count=3 réussit. Constaté : ${error}. La variable web_count existe-t-elle ?`);
      const creates = changes.filter((c) => c.actions.includes('create'));
      const deletes = changes.filter((c) => c.actions.includes('delete'));
      assert(deletes.length === 0, `Attendu : aucune destruction. Constaté : ${deletes.map((c) => c.address).join(', ')}. Les serveurs sont-ils créés avec for_each sur leurs noms ?`);
      assert(creates.length === 1 && creates[0].address.includes('prod-web-3'), `Attendu : un seul ajout, prod-web-3. Constaté : ${creates.map((c) => c.address).join(', ') || 'aucun ajout'}. As-tu appliqué web_count = 2 d'abord ?`);
    }
  }
]);

export const hints = [
  'Le check lance lui-même ce plan : il faut seulement que ton code et ta production soient dans l’état demandé à l’étape 1.',
  'Le plan doit trouver deux serveurs existants et en ajouter un : terraform.tfvars dit web_count = 2, et ce nombre est appliqué.',
  'web_count = 2 dans terraform.tfvars, terraform apply, puis terraform plan -var web_count=3 : « Plan: 1 to add, 0 to change, 0 to destroy ».'
];

export const points = 30;
