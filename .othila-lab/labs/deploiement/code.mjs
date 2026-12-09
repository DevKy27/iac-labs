import { assert } from '@othila-academy/lab';
import { requireFile } from '../../shared/ansible.mjs';
import { dockerExec } from '../../shared/docker.mjs';
import { requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Déposer le code';
export const explain = 'Pourquoi fabriquer l’archive une fois sur le poste, plutôt que lancer npm ci sur chaque serveur ?';
export const instructions = `Dans deploy.yml, retire les « # » de la tâche « Code de la version dans /opt/reservations » et complète-la :
le module qui copie une archive du poste vers le serveur et l'y décompresse (ansible-doc -l | grep -i archive).
Source : la variable build_archive ; destination : /opt/reservations. Exemple complet d'une tâche voisine :
    - name: Page de maintenance
      ansible.builtin.copy:
        src: "{{ maintenance_page }}"
        dest: /var/www/maintenance.html
        mode: "0644"
Puis :
  ansible-playbook deploy.yml
  ansible dev -m ansible.builtin.command -a "ls /opt/reservations"

À expliquer (npx lab submit deploiement code) : pourquoi fabriquer l'archive une fois sur le poste, plutôt que lancer npm ci sur chaque serveur ?`;

export const checks = avecIndice('deploiement', 'code', [
  {
    id: 'code-sur-dev',
    label: 'dev-web-1 a le code de l’application et ses dépendances dans /opt/reservations',
    run: async () => {
      requireFile('deploy.yml');
      await requireRunning('dev-web-1', 'usine rebuild dev');
      const { code } = await dockerExec('dev-web-1', ['test', '-f', '/opt/reservations/src/server.js', '-a', '-d', '/opt/reservations/node_modules/pg']);
      assert(code === 0, 'Attendu : /opt/reservations/src/server.js et node_modules/ sur dev-web-1. Constaté : absents. ansible-playbook deploy.yml, et lis la tâche du code dans le récapitulatif.');
    }
  }
]);

export const hints = [
  'Que dit ansible-playbook deploy.yml pour la tâche du code ? Et ansible-doc ansible.builtin.unarchive, pour src: ?',
  'unarchive copie l’archive depuis le poste (src:) puis la décompresse sur le serveur (dest:) ; le dossier de destination doit exister (c’est le cas).',
  'ansible.builtin.unarchive: avec src: "{{ build_archive }}" et dest: /opt/reservations ; puis ansible-playbook deploy.yml.'
];

export const points = 30;
