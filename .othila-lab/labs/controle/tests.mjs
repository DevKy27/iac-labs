import { assert } from '@othila-academy/lab';
import { ROOT, run, tail } from '../../shared/run.mjs';
import { verifyIn, withSabotage } from '../../shared/sabotage.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Des tests, et une commande qui vérifie tout';
export const explain = 'Qu’est-ce qu’un test en mode plan ne peut pas vérifier ?';
export const instructions = `Ouvre project/tests/plateforme.tftest.hcl. Le premier test est complet : lis-le. Complète les deux autres, chacun
d'un bloc assert { condition = …, error_message = "…" } :
  la_prod_a_au_moins_deux_serveurs    length(docker_container.web) >= 2
  chaque_serveur_est_sur_back          pour chaque serveur web, la liste des noms de ses networks_advanced
                                       contient "citest-back" (alltrue, contains)
  cd project && terraform init && terraform test        (en mode plan : rien n'est créé)
Puis la commande qui enchaîne tous les contrôles, depuis la racine du dépôt :
  usine verify
Un test qui ne casse jamais ne sert à rien : retire un instant le second networks_advanced d'un serveur web
dans le module, relance terraform test, et remets-le. Le check sabote une copie de ton projet de la même façon.

À expliquer (npx lab submit controle tests) : qu'est-ce qu'un test en mode plan ne peut pas vérifier ?`;

export const checks = avecIndice('controle', 'tests', [
  {
    id: 'verify-vert',
    label: 'usine verify passe sur ton projet',
    passesOnStart: true,
    run: async () => {
      const r = await run(`${ROOT}scripts/usine`, ['verify'], { timeout: 600000 });
      const out = r.stdout + r.stderr;
      const stage = /premier échec : ([^\n]*)\./.exec(out)?.[1];
      const fix = stage === 'format conforme' ? ' Lance terraform fmt -recursive project/infra.' : '';
      assert(r.code === 0, `Attendu : usine verify rend 0. Constaté : arrêt ${stage ? `à « ${stage} »` : ''} : ${tail(out, 4)}.${fix}`);
    }
  },
  {
    id: 'verify-attrape-sabotage',
    label: 'sur une copie où les serveurs web ne sont plus sur back, usine verify échoue à terraform test',
    run: async () => {
      const r = await withSabotage('web-hors-back', verifyIn);
      const stage = /premier échec : ([^\n]*)\./.exec(r.out)?.[1];
      assert(r.code !== 0, 'Attendu : usine verify arrêté par terraform test quand un serveur web quitte back. Constaté : tout passe : le test chaque_serveur_est_sur_back ne vérifie rien.');
      assert(/terraform test/.test(stage ?? ''), `Attendu : usine verify arrêté par terraform test. Constaté : arrêté avant, à « ${stage ?? 'inconnu'} » : corrige d’abord ce qui échoue sur ton projet (premier check de cette étape).`);
    }
  }
]);

export const hints = [
  'Dans un test, on lit les ressources du module comme dans le code : docker_container.web est une map, chaque élément a ses networks_advanced.',
  'length(docker_container.web) >= 2 ; pour back : alltrue([for w in docker_container.web : contains([for n in w.networks_advanced : n.name], "citest-back")]).',
  'assert { condition = length(docker_container.web) >= 2 ; error_message = "…" } ; assert { condition = alltrue([for w in docker_container.web : contains([for n in w.networks_advanced : n.name], "citest-back")]) ; error_message = "…" } ; puis usine verify.'
];

export const points = 40;
