import { requireZeroChange } from '../../shared/ansible.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Rejouer : zéro changement';
export const explain = 'Pourquoi un second passage sans changement est-il une preuve, et de quoi ?';
export const instructions = `Relance le playbook sans rien modifier :
  ansible-playbook premier.yml
Le récapitulatif doit annoncer changed=0 : tout est déjà conforme, rien n'a été refait. C'est l'idempotence : on
peut relancer un playbook à tout moment, il ne touche qu'à ce qui a dérivé. Essaie : supprime la bannière à la
main (ansible dev -b -m ansible.builtin.file -a "path=/etc/reservations/banniere.txt state=absent"), relance :
une seule tâche changed. Le check relance lui-même le playbook.

À expliquer (npx lab submit ansible rejouer) : pourquoi un second passage sans changement est-il une preuve, et de quoi ?`;

export const checks = avecIndice('ansible', 'rejouer', [
  {
    id: 'premier-zero-changement',
    label: 'un nouveau passage de premier.yml annonce changed=0 (le check le lance)',
    run: async () => {
      await requireZeroChange('premier.yml');
    }
  }
]);

export const hints = [
  'Lance ansible-playbook premier.yml deux fois : quelle tâche est changed au second passage ?',
  'Une tâche toujours changed est souvent une commande (command, shell) qui ne sait pas dire si elle a agi ; les modules user et copy, eux, comparent avant d’agir.',
  'Garde les deux tâches de la correction : ansible.builtin.user et ansible.builtin.copy (dest, content, mode). Puis ansible-playbook premier.yml, deux fois.'
];

export const points = 30;
