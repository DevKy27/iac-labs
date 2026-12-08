import { assert } from '@othila-academy/lab';
import { requireFile } from '../../shared/ansible.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { banner } from '../../shared/serveurs.mjs';

export const title = 'La même bannière en test et en prod';
export const explain = 'Que montre --check --diff, et pourquoi ne remplace-t-il pas un vrai passage ?';
export const instructions = `Facultatif. Le playbook vise dev. Fais-lui viser le groupe web (hosts: web), puis, sans toucher à dev :
  ansible-playbook premier.yml --check --diff --limit test,prod    ce qui changerait, sans rien changer
  ansible-playbook premier.yml --limit test,prod
  curl -s http://test-lb/ ; curl -s http://prod-lb/

À expliquer (npx lab submit ansible bonus-limit) : que montre --check --diff, et pourquoi ne remplace-t-il pas un vrai passage ?`;

export const checks = avecIndice('ansible', 'bonus-limit', [
  {
    id: 'banniere-test-prod',
    label: 'test-lb et prod-lb servent aussi une bannière',
    run: async () => {
      requireFile('premier.yml');
      for (const env of ['test', 'prod']) {
        assert((await banner(env)).length > 0, `Attendu : une bannière derrière ${env}-lb. Constaté : aucune. hosts: web, puis ansible-playbook premier.yml --limit test,prod.`);
      }
    }
  }
]);

export const hints = [
  'Que répond ansible-playbook premier.yml --limit test si le play vise dev ?',
  '--limit restreint les machines d’un play, il n’en ajoute pas : le play doit viser un groupe qui contient test et prod.',
  'hosts: web dans premier.yml ; ansible-playbook premier.yml --limit test,prod ; curl -s http://test-lb/.'
];

export const points = 20;
