import { assert } from '@othila-academy/lab';
import { playbook, requireFile } from '../../shared/ansible.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Un gabarit et des variables';
export const explain = 'Où Ansible trouve-t-il db_host quand il remplit le gabarit pour dev-web-1 ?';
export const instructions = `Le fichier d'environnement est écrit en dur. Remplace-le par un gabarit :
  1. roles/reservations/templates/reservations.env.j2 : colle les lignes de content:, puis remplace les valeurs
     propres à un environnement par leur variable ({{ db_host }}, {{ db_password }}, {{ log_level }}…) ;
  2. dans la tâche, remplace le module copy et son content: par le module template (src: reservations.env.j2).
Les variables viennent de defaults/main.yml et de group_vars/dev.yml. Exemple complet d'une tâche voisine :
    - name: Configuration du répartiteur
      ansible.builtin.template:
        src: lb.conf.j2
        dest: /etc/nginx/conf.d/lb.conf
        mode: "0644"
Puis :
  ansible-playbook site.yml                                         changed=0 : le gabarit rend le même fichier
  ansible-playbook site.yml --check --diff -e log_level=debug       ce que changerait une autre valeur

À expliquer (npx lab submit roles gabarit) : où Ansible trouve-t-il db_host quand il remplit le gabarit pour dev-web-1 ?`;

export const checks = avecIndice('roles', 'gabarit', [
  {
    id: 'env-depuis-gabarit',
    label: 'le fichier d’environnement vient du gabarit : avec log_level=debug, --check --diff annonce LOG_LEVEL=debug',
    run: async () => {
      requireFile('roles/reservations/templates/reservations.env.j2');
      const r = await playbook('site.yml', ['--limit', 'dev', '--check', '--diff', '-e', 'log_level=debug']);
      assert(r.code === 0, `Attendu : un passage à blanc sans erreur. Constaté : ${r.why}.`);
      assert(/^\+LOG_LEVEL=debug$/m.test(r.stdout), 'Attendu : une différence +LOG_LEVEL=debug sur le fichier d’environnement. Constaté : aucune. Le gabarit utilise-t-il {{ log_level }} ?');
      assert(/^\+\+\+ after: \S+\.j2$/m.test(r.stdout), 'Attendu : le fichier rendu depuis reservations.env.j2 (module template). Constaté : il vient encore du content: du module copy.');
    }
  }
]);

export const hints = [
  'Que montre ansible-playbook site.yml --check --diff -e log_level=debug pour la tâche du fichier d’environnement ?',
  'Un gabarit Jinja2 recopie son texte et remplace chaque {{ variable }} par sa valeur ; le module template le lit dans templates/ du rôle (src: sans chemin).',
  'Le gabarit : APP_VERSION={{ app_version }}, …, DB_HOST={{ db_host }}, DB_PASSWORD={{ db_password }}, LOG_LEVEL={{ log_level }} ; la tâche : ansible.builtin.template avec src: reservations.env.j2, dest, owner, group, mode.'
];

export const points = 40;
