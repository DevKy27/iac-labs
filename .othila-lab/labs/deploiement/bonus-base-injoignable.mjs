import { assert } from '@othila-academy/lab';
import { playbook } from '../../shared/ansible.mjs';
import { dockerExec } from '../../shared/docker.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const envHost = async () =>
  (await dockerExec('dev-web-1', ['sh', '-c', '. /etc/reservations/reservations.env && echo "$DB_HOST"'])).stdout.trim();

export const title = 'Échouer tôt si la base est injoignable';
export const explain = 'Pourquoi vaut-il mieux échouer avant d’écrire le fichier d’environnement qu’après ?';
export const instructions = `Facultatif. Si la base est injoignable, le passage doit s'arrêter avant de toucher au serveur, avec un message clair.
  1. dans vars:, ajoute db_host: dev-db, et utilise "{{ db_host }}" dans le fichier d'environnement ;
  2. avant la tâche du code, une tâche ansible.builtin.wait_for (host: "{{ db_host }}", port: 5432, timeout: 5,
     msg: un message en français) ;
  3. ansible-playbook deploy.yml -e db_host=base-absente : échec en quelques secondes, rien n'a changé sur dev.

À expliquer (npx lab submit deploiement bonus-base-injoignable) : pourquoi vaut-il mieux échouer avant d'écrire le fichier d'environnement qu'après ?`;

export const checks = avecIndice('deploiement', 'bonus-base-injoignable', [
  {
    id: 'echec-avant-ecriture',
    label: 'avec db_host=base-absente, deploy.yml échoue en moins de 30 s, avant d’écrire le fichier d’environnement',
    run: async () => {
      const start = Date.now();
      const r = await playbook('deploy.yml', ['-e', 'db_host=base-absente']);
      const seconds = Math.round((Date.now() - start) / 1000);
      const host = await envHost();
      if (host !== 'dev-db') await playbook('deploy.yml');
      assert(r.code !== 0, 'Attendu : un échec. Constaté : le passage réussit avec une base absente. db_host est-il une variable, utilisée par le fichier d’environnement et par wait_for ?');
      assert(host === 'dev-db', 'Attendu : le fichier d’environnement intact. Constaté : DB_HOST=base-absente y a été écrit (le check l’a rétabli). Place wait_for avant les tâches qui écrivent.');
      assert(seconds < 30, `Attendu : un échec en moins de 30 s. Constaté : ${seconds} s. timeout: 5 sur wait_for.`);
    }
  }
]);

export const hints = [
  'Que fait ansible-playbook deploy.yml -e db_host=base-absente aujourd’hui : où échoue-t-il, et au bout de combien de temps ?',
  'wait_for attend qu’un port réponde (host:, port:, timeout:) et échoue avec msg: sinon. -e donne à une variable la valeur la plus forte.',
  'vars: db_host: dev-db ; DB_HOST={{ db_host }} dans content: ; avant le code : ansible.builtin.wait_for avec host: "{{ db_host }}", port: 5432, timeout: 5, msg: "La base est injoignable".'
];

export const points = 20;
