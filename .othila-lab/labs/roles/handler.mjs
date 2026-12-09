import { assert } from '@othila-academy/lab';
import { handlerHosts, playbook, requireFile } from '../../shared/ansible.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Redémarrer seulement si besoin';
export const explain = 'Pourquoi un handler plutôt qu’une tâche « service : restarted » à chaque passage ?';
export const instructions = `Au lab deploiement, un fichier d'environnement modifié ne redémarrait pas l'application : elle gardait l'ancien
réglage. Un handler corrige cela :
  1. roles/reservations/handlers/main.yml : un handler « Redémarrer reservations » (module service, state: restarted) ;
  2. sur la tâche du gabarit (et sur celle du code), la ligne notify: Redémarrer reservations ;
  3. juste avant « Service démarré », la tâche meta: flush_handlers donnée en commentaire dans handlers/main.yml :
     le redémarrage a lieu avant la vérification de /ready, pas après.
Puis :
  ansible-playbook site.yml                                        rien ne redémarre
  ansible-playbook site.yml --check --diff -e log_level=debug      RUNNING HANDLER : il redémarrerait

À expliquer (npx lab submit roles handler) : pourquoi un handler plutôt qu'une tâche « service : restarted » à chaque passage ?`;

export const checks = avecIndice('roles', 'handler', [
  {
    id: 'handler-sur-changement',
    label: 'un fichier d’environnement modifié déclenche le redémarrage de dev-web-1 (passage à blanc, --check)',
    run: async () => {
      requireFile('roles/reservations/handlers/main.yml');
      const r = await playbook('site.yml', ['--limit', 'dev', '--check', '-e', 'log_level=debug']);
      assert(r.code === 0, `Attendu : un passage à blanc sans erreur. Constaté : ${r.why}.`);
      const hosts = handlerHosts(r.stdout);
      assert(hosts.includes('dev-web-1'), 'Attendu : RUNNING HANDLER … changed: [dev-web-1]. Constaté : aucun handler déclenché. notify: sur la tâche du gabarit, avec le nom exact du handler.');
    }
  }
]);

export const hints = [
  'Que montre ansible-playbook site.yml --check -e log_level=debug : une ligne RUNNING HANDLER ?',
  'notify: cite le nom du handler, au caractère près ; le handler vit dans handlers/main.yml du rôle ; il ne tourne que si la tâche qui le notifie est changed.',
  'handlers/main.yml : - name: Redémarrer reservations, ansible.builtin.service avec name: reservations, state: restarted ; notify: Redémarrer reservations sur le gabarit ; ansible.builtin.meta: flush_handlers avant Service démarré.'
];

export const points = 40;
