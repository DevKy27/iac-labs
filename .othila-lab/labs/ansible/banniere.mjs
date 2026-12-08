import { assert } from '@othila-academy/lab';
import { requireFile } from '../../shared/ansible.mjs';
import { banner } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Une bannière, derrière le répartiteur';
export const explain = 'Comment le module copy sait-il qu’il n’a rien à faire au passage suivant ?';
export const instructions = `La page d'attente des serveurs affiche le fichier /etc/reservations/banniere.txt s'il existe. Dans premier.yml,
retire le « # » de la seconde tâche et complète-la : le fichier /etc/reservations/banniere.txt, avec un texte de
ton choix (argument content:), lisible par tous (mode: "0644"). Exemple complet d'une tâche voisine :
    - name: Message d'accueil SSH
      ansible.builtin.copy:
        dest: /etc/motd
        content: "Serveur géré par Ansible\\n"
        mode: "0644"
Puis :
  ansible-playbook premier.yml
  curl -s http://dev-lb/
Lis le récapitulatif : combien de tâches sont changed, et lesquelles sont ok ?

À expliquer (npx lab submit ansible banniere) : comment le module copy sait-il qu'il n'a rien à faire au passage suivant ?`;

export const checks = avecIndice('ansible', 'banniere', [
  {
    id: 'banniere-dev',
    label: 'dev-lb sert la page d’attente avec une bannière',
    run: async () => {
      requireFile('premier.yml');
      const text = await banner('dev');
      assert(text.length > 0, 'Attendu : une bannière sous la première ligne de la page de dev-lb. Constaté : aucune. ansible-playbook premier.yml, puis curl -s http://dev-lb/.');
    }
  }
]);

export const hints = [
  'Que dit le récapitulatif de ansible-playbook premier.yml pour la tâche de la bannière : ok, changed, failed ?',
  'Le module copy écrit un fichier sur le serveur : dest: pour le chemin, content: pour le texte (plutôt que src:), mode: pour les droits.',
  'ansible.builtin.copy: avec dest: /etc/reservations/banniere.txt, content: "Équipe exploitation\\n", mode: "0644" ; puis ansible-playbook premier.yml.'
];

export const points = 30;
