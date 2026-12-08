import { assert } from '@othila-academy/lab';
import { hostVars, hostsOf, inventory } from '../../shared/ansible.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Une configuration par environnement';
export const explain = 'Si web et prod définissent tous deux db_host, lequel l’emporte pour prod-web-1, et pourquoi ?';
export const instructions = `group_vars/dev.yml donne à dev sa base et son mot de passe. Écris group_vars/test.yml et group_vars/prod.yml sur
le même modèle : test-db et prod-db, et les mots de passe de project/infra/envs/<env>/terraform.tfvars. Le mot de
passe y reste en clair : c'est une dette, que le lab securite remboursera. Puis :
  ansible-inventory --host prod-web-1 --playbook-dir .
  ansible prod -m ansible.builtin.debug -a var=db_host --playbook-dir .

À expliquer (npx lab submit roles group-vars) : si web et prod définissent tous deux db_host, lequel l'emporte pour prod-web-1, et pourquoi ?`;

export const checks = avecIndice('roles', 'group-vars', [
  {
    id: 'vars-par-env',
    label: 'chaque serveur de test et de prod a sa base (db_host = <env>-db) et un mot de passe',
    run: async () => {
      const inv = await inventory();
      for (const env of ['test', 'prod']) {
        for (const host of hostsOf(inv, env)) {
          const vars = await hostVars(host);
          assert(vars.db_host === `${env}-db`, `Attendu : db_host = ${env}-db pour ${host}. Constaté : ${vars.db_host ?? 'absent'}. Écris group_vars/${env}.yml.`);
          assert(vars.db_password, `Attendu : db_password pour ${host}. Constaté : absent. group_vars/${env}.yml.`);
        }
      }
    }
  }
]);

export const hints = [
  'Que montre ansible-inventory --host prod-web-1 --playbook-dir . : db_host, db_password ?',
  'group_vars/<groupe>.yml s’applique aux machines du groupe : le nom du fichier est celui du groupe de l’inventaire (dev, test, prod).',
  'group_vars/prod.yml : db_host: prod-db et db_password: lab-prod-password ; group_vars/test.yml : test-db et lab-test-password.'
];

export const points = 30;
