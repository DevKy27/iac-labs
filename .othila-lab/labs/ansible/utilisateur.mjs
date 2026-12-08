import { assert } from '@othila-academy/lab';
import { requireFile } from '../../shared/ansible.mjs';
import { dockerExec } from '../../shared/docker.mjs';
import { requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Une première tâche';
export const explain = 'Que fait le module user si le compte existe déjà, et pourquoi est-ce important ?';
export const instructions = `Ouvre premier.yml : un play sur le groupe dev, become: true (les tâches tournent en root, par sudo), et une
tâche nommée, à compléter. Elle crée l'utilisateur applicatif reservations : un compte système, sans shell de
connexion (/usr/sbin/nologin), sans dossier personnel. Le module : à toi de le trouver (ansible-doc -l | grep -i
user, puis ansible-doc <module> pour ses arguments). Exemple complet d'une tâche voisine, qui crée un groupe :
    - name: Groupe des exploitants
      ansible.builtin.group:
        name: exploitation
        system: true
Puis :
  ansible-playbook premier.yml --syntax-check
  ansible-playbook premier.yml
  ansible dev -m ansible.builtin.command -a "id reservations"

À expliquer (npx lab submit ansible utilisateur) : que fait le module user si le compte existe déjà, et pourquoi est-ce important ?`;

export const checks = avecIndice('ansible', 'utilisateur', [
  {
    id: 'utilisateur-sur-dev',
    label: 'dev-web-1 a un compte système reservations, sans shell de connexion',
    run: async () => {
      requireFile('premier.yml');
      await requireRunning('dev-web-1', 'usine rebuild dev');
      const { code, stdout } = await dockerExec('dev-web-1', ['getent', 'passwd', 'reservations']);
      assert(code === 0, 'Attendu : un compte reservations sur dev-web-1. Constaté : absent. ansible-playbook premier.yml, et lis son récapitulatif ; --syntax-check situe une faute de forme.');
      const [, , uid, , , , shell] = stdout.trim().split(':');
      assert(+uid < 1000, `Attendu : un compte système (uid < 1000). Constaté : uid ${uid}. Argument system: true.`);
      assert(/nologin|false/.test(shell), `Attendu : aucun shell de connexion. Constaté : ${shell}. Argument shell: /usr/sbin/nologin.`);
    }
  }
]);

export const hints = [
  'Quel module gère les comptes Unix ? ansible-doc -l | grep -i user. Quels arguments donne ansible-doc pour un compte système sans shell ?',
  'Le module s’écrit sous le nom de la tâche, au même niveau que name:, avec son nom complet (ansible.builtin.…) ; ses arguments, indentés de deux espaces dessous.',
  'ansible.builtin.user: puis name: reservations, system: true, shell: /usr/sbin/nologin, create_home: false ; ansible-playbook premier.yml.'
];

export const points = 30;
