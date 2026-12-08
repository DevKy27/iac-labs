import { requireLint, requireZeroChange } from '../../shared/ansible.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Rejouer : zéro changement';
export const explain = 'Quelle tâche de deploy.yml serait « changed » à chaque passage sans son creates:, et pourquoi ?';
export const instructions = `Relance le playbook sans rien modifier, puis fais-le relire :
  ansible-playbook deploy.yml          changed=0
  ansible-lint --profile min deploy.yml
Puis remplace LOG_LEVEL=info par LOG_LEVEL=debug dans la tâche du fichier d'environnement, et relance : une tâche
changed. L'application a-t-elle redémarré pour lire ce réglage ? Compare le numéro de son processus avant et après :
  ansible dev -b -m ansible.builtin.command -a "cat /run/reservations.pid"
Rien ne la redémarre : c'est le sujet du handler, au lab roles. Remets LOG_LEVEL=info et relance une fois.

À expliquer (npx lab submit deploiement rejouer) : quelle tâche de deploy.yml serait « changed » à chaque passage sans son creates:, et pourquoi ?`;

export const checks = avecIndice('deploiement', 'rejouer', [
  {
    id: 'deploy-zero-changement',
    label: 'un nouveau passage de deploy.yml annonce changed=0 (le check le lance)',
    run: async () => {
      await requireZeroChange('deploy.yml');
    }
  },
  {
    id: 'deploy-lint-min',
    label: 'ansible-lint --profile min passe sur deploy.yml',
    run: async () => requireLint('deploy.yml')
  }
]);

export const hints = [
  'Lance ansible-playbook deploy.yml deux fois : quelle tâche est changed au second passage ?',
  'Le fichier d’environnement change-t-il à chaque passage (une date, un commit qui bouge) ? Le code : as-tu commité app/ entre deux passages ?',
  'Garde les quatre tâches de la correction (unarchive, copy, service started, uri) ; relance deux fois ; ansible-lint --profile min deploy.yml.'
];

export const points = 40;
