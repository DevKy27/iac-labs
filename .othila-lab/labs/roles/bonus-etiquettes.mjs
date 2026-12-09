import { assert } from '@othila-academy/lab';
import { ansible, requireFile } from '../../shared/ansible.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Des étiquettes';
export const explain = 'Dans quel cas lancer seulement --tags config est-il risqué ?';
export const instructions = `Facultatif. Pose une étiquette (tags: [config]) sur la tâche du gabarit, puis :
  ansible-playbook site.yml --list-tags
  ansible-playbook site.yml --tags config      seulement la configuration
Piste sans check : une mise à jour de prod serveur par serveur (serial: 1 sur le play), sans coupure derrière
prod-lb ; observe-la avec while true; do curl -s -o /dev/null -w '%{http_code} ' http://prod-lb/ready; done.

À expliquer (npx lab submit roles bonus-etiquettes) : dans quel cas lancer seulement --tags config est-il risqué ?`;

export const checks = avecIndice('roles', 'bonus-etiquettes', [
  {
    id: 'etiquette-config',
    label: 'site.yml a au moins une étiquette (--list-tags)',
    run: async () => {
      requireFile('site.yml');
      const { stdout } = await ansible('ansible-playbook', ['site.yml', '--list-tags']);
      const tags = (stdout.match(/TASK TAGS: \[([^\]]*)\]/) ?? [])[1] ?? '';
      assert(tags.trim(), 'Attendu : au moins une étiquette. Constaté : TASK TAGS: []. tags: [config] sur la tâche du gabarit.');
    }
  }
]);

export const hints = [
  'Que montre ansible-playbook site.yml --list-tags ?',
  'tags: se pose au niveau de la tâche, comme notify: ; une liste de mots.',
  'Sur la tâche du gabarit : tags: [config] ; puis ansible-playbook site.yml --tags config.'
];

export const points = 20;
