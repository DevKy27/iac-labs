import { assert } from '@othila-academy/lab';
import { ansible, requireFile, requireZeroChange } from '../../shared/ansible.mjs';
import { tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Ranger les tâches dans un rôle';
export const explain = 'Pourquoi « zéro changement » est-il la preuve que le rangement est réussi ?';
export const instructions = `Lance deploy.yml sur la production, tel quel :
  cd project/ansible ; export ANSIBLE_CONFIG=$PWD/ansible.cfg
  ansible-playbook deploy.yml -e cible=prod
  curl -s http://prod-lb/ready
Tout y est écrit pour dev. Pour le réparer, on range d'abord. Copie le squelette du rôle :
  cp -r ../../.othila-lab/labs/roles/squelette/. .
Puis déplace les tâches de deploy.yml dans roles/reservations/tasks/main.yml, sans les modifier (son commentaire dit
comment). Les vars: de deploy.yml sont déjà dans roles/reservations/defaults/main.yml. site.yml applique le rôle à
dev :
  ansible-playbook site.yml --syntax-check
  ansible-playbook site.yml          changed=0 : rien n'a changé sur dev
Garde deploy.yml pour l'instant ; commite.

À expliquer (npx lab submit roles role) : pourquoi « zéro changement » est-il la preuve que le rangement est réussi ?`;

export const prediction = {
  promptId: 'iac-roles-deploy-prod',
  question: 'deploy.yml, écrit pour dev, est lancé sur prod (-e cible=prod). Que dit ensuite /ready derrière prod-lb ?',
  choices: ['200 : l’application est la même partout', '503 : les serveurs de prod cherchent la base de dev', 'rien : le playbook refuse de viser prod'],
  expected: '503 : les serveurs de prod cherchent la base de dev'
};

export const checks = avecIndice('roles', 'role', [
  {
    id: 'site-applique-role',
    label: 'site.yml applique le rôle reservations : ses tâches viennent du rôle (--list-tasks)',
    run: async () => {
      requireFile('site.yml', 'cp -r .othila-lab/labs/roles/squelette/. project/ansible/');
      const { code, stdout, stderr } = await ansible('ansible-playbook', ['site.yml', '--list-tasks']);
      assert(code === 0, `Attendu : site.yml lisible. Constaté : ${tail(stderr || stdout, 6)}. ansible-playbook site.yml --syntax-check situe la faute.`);
      const tasks = [...stdout.matchAll(/^\s+reservations : (.+?)\s+TAGS:/gm)].map((m) => m[1]);
      assert(tasks.length >= 6, `Attendu : les tâches de deploy.yml dans le rôle (reservations : …). Constaté : ${tasks.length} tâche(s). Colle-les dans roles/reservations/tasks/main.yml.`);
    }
  },
  {
    id: 'role-zero-changement-dev',
    label: 'un passage de site.yml sur dev annonce changed=0 (le check le lance)',
    run: async () => {
      await requireZeroChange('site.yml', ['--limit', 'dev']);
    }
  }
]);

export const hints = [
  'Que dit ansible-playbook site.yml --list-tasks : combien de tâches « reservations : … » ?',
  'Dans un rôle, tasks/main.yml est une liste de tâches, sans play autour : ni hosts:, ni tasks:. Chaque « - name: » commence en colonne 1.',
  'Copie les sept tâches de deploy.yml dans roles/reservations/tasks/main.yml, en retirant quatre espaces à chaque ligne ; ansible-playbook site.yml.'
];

export const points = 40;
