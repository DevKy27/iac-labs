import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { ROOT, run, tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const IGNORE = 'project/cloud-exemple/.trivyignore';

export const title = 'Une exception justifiée';
export const explain = 'Qui doit pouvoir accepter une exception de scan, et que doit-elle dire pour être relue dans six mois ?';
export const instructions = `Facultatif. Sans seuil, trivy config trouve encore des défauts moyens ou faibles. Corrige ceux que tu peux ; pour les
autres, écris une exception justifiée dans ${IGNORE} : une ligne de commentaire (pourquoi, jusqu'à quand), puis
l'identifiant. Puis :
  trivy config --exit-code 1 --ignorefile ${IGNORE} project/cloud-exemple ; echo $?     0
Piste sans check : un jeu de correctifs de sécurité (apt upgrade) appliqué par Ansible serveur par serveur (serial: 1).

À expliquer (npx lab submit securite bonus-exception) : qui doit pouvoir accepter une exception de scan, et que doit-elle dire pour être relue dans six mois ?`;

export const checks = avecIndice('securite', 'bonus-exception', [
  {
    id: 'exceptions-justifiees',
    label: 'trivy config ne trouve plus rien avec .trivyignore, et chaque exception est précédée d’un commentaire',
    run: async () => {
      const file = path.join(ROOT, IGNORE);
      assert(existsSync(file), `Attendu : ${IGNORE}. Constaté : absent.`);
      const lines = readFileSync(file, 'utf8').split('\n').map((l) => l.trim());
      const bare = lines.filter((l, i) => l && !l.startsWith('#') && !(lines[i - 1] ?? '').startsWith('#'));
      assert(bare.length === 0, `Attendu : un commentaire avant chaque exception. Constaté : ${bare.join(', ')} sans justification.`);
      const r = await run('trivy', ['config', '--quiet', '--exit-code', '1', '--ignorefile', IGNORE, 'project/cloud-exemple'], { timeout: 120000, env: { TRIVY_SKIP_CHECK_UPDATE: 'true' } });
      assert(r.code === 0, `Attendu : trivy config sans défaut restant. Constaté : ${tail(r.stdout || r.stderr, 3)}.`);
    }
  }
]);

export const hints = [
  'Que trouve trivy config project/cloud-exemple sans --severity ?',
  'Un fichier .trivyignore liste un identifiant par ligne ; les lignes qui commencent par # sont des commentaires.',
  'Par exemple : « # Journalisation PostgreSQL : hors périmètre de l’exemple, à revoir avant toute mise en service », puis AZU-0019.'
];

export const points = 20;
