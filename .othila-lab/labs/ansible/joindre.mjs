import { assert } from '@othila-academy/lab';
import { ansible, hostsOf, inventory } from '../../shared/ansible.mjs';
import { attach } from '../../shared/serveurs.mjs';
import { tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Joindre les serveurs';
export const explain = 'Pourquoi Ansible n’a-t-il besoin de rien installer sur les serveurs pour les configurer ?';
export const instructions = `Depuis project/ansible/ (export ANSIBLE_CONFIG=$PWD/ansible.cfg) :
  ansible web -m ansible.builtin.ping
  ansible web -m ansible.builtin.command -a hostname
La première commande ouvre une session SSH sur chaque serveur et y lance un petit programme Python : SUCCESS et
« pong ». La seconde est une commande ad hoc : une tâche lancée à la volée, sans playbook. Pourquoi est-elle
« CHANGED » alors qu'elle n'a rien modifié ?
Repère : ansible.cfg dit déjà quel utilisateur (deploy) et quelle clé (~/.ssh/usine_lab) utiliser. Si un serveur
est UNREACHABLE : usine attach rattache le devcontainer aux réseaux front.

À expliquer (npx lab submit ansible joindre) : pourquoi Ansible n'a-t-il besoin de rien installer sur les serveurs pour les configurer ?`;

export const checks = avecIndice('ansible', 'joindre', [
  {
    id: 'ping-web',
    label: 'ansible web -m ping joint chaque serveur du groupe web en SSH',
    run: async () => {
      const web = hostsOf(await inventory(), 'web');
      assert(web.length > 0, 'Attendu : des serveurs dans le groupe web. Constaté : groupe web vide (étape inventaire).');
      await attach();
      const { stdout, stderr } = await ansible('ansible', ['web', '-m', 'ansible.builtin.ping']);
      const ok = [...stdout.matchAll(/^(\S+) \| SUCCESS/gm)].map((m) => m[1]);
      const ko = web.filter((h) => !ok.includes(h));
      assert(ko.length === 0, `Attendu : SUCCESS pour ${web.join(', ')}. Constaté : en échec ${ko.join(', ')} — ${tail(stdout || stderr, 2)}. usine attach, puis relance.`);
    }
  }
]);

export const hints = [
  'Que dit Ansible pour le serveur en échec : UNREACHABLE (SSH) ou FAILED (Python, droits) ?',
  'UNREACHABLE : le devcontainer doit être sur le réseau front de chaque environnement (usine attach) ; l’adresse vient de terraform.sh (ansible_host).',
  'usine attach ; puis, depuis project/ansible/ : export ANSIBLE_CONFIG=$PWD/ansible.cfg ; ansible web -m ansible.builtin.ping.'
];

export const points = 20;
