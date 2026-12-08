import { assert } from '@othila-academy/lab';
import { plannedChanges } from '../../shared/terraform.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Un serveur de plus';
export const explain = 'Pourquoi le plan touche-t-il au répartiteur, alors que tu n’as changé qu’un nombre de serveurs ?';
export const instructions = `Prévois, sans appliquer :
  terraform plan -var web_count=3
Lis le plan en entier : qu'arrive-t-il à prod-lb, et pourquoi ? Le symbole -/+ veut dire « détruire puis
recréer ». Quelle ligne de ton code relie le répartiteur à la liste des serveurs ?
Pour voir l'ordre des créations que Terraform en déduit :
  terraform graph | grep -- '->' | head
N'applique pas : la production reste à deux serveurs.

À expliquer (npx lab submit dependances croissance) : pourquoi le plan touche-t-il au répartiteur, alors que tu n'as changé qu'un nombre de serveurs ?`;

export const checks = avecIndice('dependances', 'croissance', [
  {
    id: 'plan-ajout-et-lb',
    label: 'avec web_count=3, le plan ajoute prod-web-3 et met à jour le répartiteur, sans détruire de serveur',
    run: async () => {
      const { error, changes } = await plannedChanges('prod', ['-var', 'web_count=3']);
      assert(!error, `Attendu : terraform plan -var web_count=3 réussit. Constaté : ${error}`);
      const web = changes.filter((c) => c.type === 'docker_container' && c.address.includes('prod-web-'));
      assert(web.length === 1 && web[0].address.includes('prod-web-3') && web[0].actions.join() === 'create', `Attendu : un seul serveur touché, prod-web-3, créé. Constaté : ${web.map((c) => `${c.address} (${c.actions.join('/')})`).join(', ') || 'aucun'}.`);
      const lb = changes.find((c) => c.type === 'docker_container' && /\.lb\b|"prod-lb"/.test(c.address));
      assert(lb, `Attendu : le répartiteur dans le plan (sa configuration change). Constaté : ${changes.map((c) => c.address).join(', ')}. La configuration est-elle calculée à partir de local.web_names ?`);
      const others = changes.filter((c) => c !== lb && !web.includes(c) && c.actions.includes('delete'));
      assert(others.length === 0, `Attendu : aucune autre destruction. Constaté : ${others.map((c) => c.address).join(', ')}.`);
    }
  }
]);

export const hints = [
  'Le check lance lui-même ce plan : ta production doit être à deux serveurs, appliquée, avec un répartiteur qui suit leur liste.',
  'Le contenu du bloc upload est calculé à partir des noms des serveurs : s’il les cite en dur, il ne change pas.',
  'Dans prod-lb : content = templatefile("${path.module}/../../../../infra/lb/lb.conf.tftpl", { servers = sort(local.web_names) }) ; terraform apply ; puis terraform plan -var web_count=3.'
];

export const points = 30;
