import { assert } from '@othila-academy/lab';
import { sections } from '../../shared/secrets.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const ATTENDUES = ['secrets', 'conformité', 'mises à jour', 'détection'];

export const title = 'Le plan de sécurisation';
export const explain = 'Quelle mesure de ton plan aurait empêché la fuite de lab-prod-password, et laquelle l’aurait seulement détectée ?';
export const instructions = `Complète project/runbooks/SECURITE.md : le plan de sécurisation de l'équipe, une section par sujet.
  ## Secrets          où ils vivent maintenant, qui y a accès, comment on les fait tourner (et quand)
  ## Conformité       ce que l'on scanne (trivy config, ansible-lint), quand (usine verify, le pipeline), le seuil
  ## Mises à jour     les correctifs des serveurs (Ansible, serveur par serveur), les images et les outils épinglés
  ## Détection        comment on saurait qu'un secret a fui, ou qu'un serveur a dérivé (plan, second passage)
Quelques lignes par section : des faits de ton projet, pas des généralités. Commite.

À expliquer (npx lab submit securite runbook) : quelle mesure de ton plan aurait empêché la fuite de lab-prod-password, et laquelle l'aurait seulement détectée ?`;

export const checks = avecIndice('securite', 'runbook', [
  {
    id: 'securite-quatre-sections',
    label: 'SECURITE.md a les sections Secrets, Conformité, Mises à jour et Détection',
    run: async () => {
      const found = sections('project/runbooks/SECURITE.md');
      assert(found, 'Attendu : project/runbooks/SECURITE.md. Constaté : absent.');
      const missing = ATTENDUES.filter((s) => !found.some((f) => f.startsWith(s)));
      assert(missing.length === 0, `Attendu : les sections ${ATTENDUES.join(', ')}. Constaté : il manque ${missing.join(', ')}.`);
    }
  }
]);

export const hints = [
  'Quelles sections (## …) a ton SECURITE.md ?',
  'Un titre de section commence par « ## » en début de ligne ; les accents comptent (Conformité, Détection).',
  '## Secrets, ## Conformité, ## Mises à jour, ## Détection, chacune avec quelques lignes tirées de ce lab.'
];

export const points = 30;
