import { assert } from '@othila-academy/lab';
import { requireFile } from '../../shared/ansible.mjs';
import { dockerExec } from '../../shared/docker.mjs';
import { requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Le fichier d’environnement';
export const explain = 'Le mot de passe de la base est maintenant écrit à combien d’endroits de ton dépôt ?';
export const instructions = `L'application lit sa configuration dans ses variables d'environnement ; le script de service les prend dans
/etc/reservations/reservations.env (format KEY=valeur). Retire les « # » de la tâche « Fichier d'environnement de
l'application » et complète-la, avec le module copy et un contenu en ligne (content: |), propriétaire root,
mode "0600" (il contient un mot de passe). Les lignes :
  APP_VERSION={{ app_version }}
  APP_COMMIT={{ app_commit }}
  DB_HOST=dev-db
  DB_NAME=reservations
  DB_USER=reservations
  DB_PASSWORD=lab-dev-password        (celui de project/infra/envs/dev/terraform.tfvars)
  LOG_LEVEL=info
Puis : ansible-playbook deploy.yml

À expliquer (npx lab submit deploiement environnement) : le mot de passe de la base est maintenant écrit à combien d'endroits de ton dépôt ?`;

export const checks = avecIndice('deploiement', 'environnement', [
  {
    id: 'env-sur-dev',
    label: 'dev-web-1 a un fichier d’environnement qui désigne la base de dev, lisible par root seulement',
    run: async () => {
      requireFile('deploy.yml');
      await requireRunning('dev-web-1', 'usine rebuild dev');
      const file = '/etc/reservations/reservations.env';
      const exists = await dockerExec('dev-web-1', ['test', '-f', file]);
      assert(exists.code === 0, `Attendu : ${file} sur dev-web-1. Constaté : absent. ansible-playbook deploy.yml.`);
      const r = await dockerExec('dev-web-1', ['sh', '-c', `stat -c '%U %a' ${file}; . ${file}; echo "$DB_HOST"; test -n "$DB_PASSWORD" && echo motdepasse`]);
      const [mode, host, pass] = r.stdout.trim().split('\n');
      assert(mode === 'root 600', `Attendu : propriétaire root, mode 600. Constaté : ${mode}. Arguments owner: root et mode: "0600".`);
      assert(host === 'dev-db', `Attendu : DB_HOST=dev-db. Constaté : ${host || 'vide'}.`);
      assert(pass === 'motdepasse', 'Attendu : DB_PASSWORD renseigné. Constaté : vide.');
    }
  }
]);

export const hints = [
  'Que dit ansible-playbook deploy.yml --syntax-check ? Un bloc content: | attend ses lignes indentées sous lui.',
  'copy sait écrire un fichier à partir d’un texte : content: | puis les lignes, indentées de deux espaces de plus ; dest:, owner:, group:, mode:.',
  'ansible.builtin.copy: avec dest: /etc/reservations/reservations.env, owner: root, group: root, mode: "0600", content: | et les sept lignes KEY=valeur.'
];

export const points = 30;
