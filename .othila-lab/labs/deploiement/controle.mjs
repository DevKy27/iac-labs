import { assert } from '@othila-academy/lab';
import { playbook } from '../../shared/ansible.mjs';
import { get, seen } from '../../shared/http.mjs';
import { attach } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Vérifier depuis le playbook';
export const explain = 'Pourquoi vérifier /ready dans le playbook, alors que le check du lab le fait déjà ?';
export const instructions = `Un passage vert ne prouve pas que l'application marche : il prouve que les tâches ont réussi. Retire les « # »
de la dernière tâche et complète-la : le module qui fait une requête HTTP (ansible-doc ansible.builtin.uri), sur
http://localhost:8080/ready, depuis le serveur. Le service met quelques secondes à joindre la base : enregistre le
résultat (register: ready) et réessaie (retries: 15, delay: 2, until: ready.status == 200).
Exemple complet d'une tâche voisine :
    - name: Le répartiteur répond
      ansible.builtin.uri:
        url: http://localhost/
      register: page
      retries: 5
      delay: 1
      until: page.status == 200
Puis : ansible-playbook deploy.yml ; curl -s http://dev-lb/ready

À expliquer (npx lab submit deploiement controle) : pourquoi vérifier /ready dans le playbook, alors que le check du lab le fait déjà ?`;

export const checks = avecIndice('deploiement', 'controle', [
  {
    id: 'ready-dev',
    label: 'dev-lb sert /ready en HTTP 200 : l’application joint la base de dev',
    run: async () => {
      await attach();
      const r = await get('http://dev-lb/ready');
      assert(r.status === 200 && r.json?.status === 'ready', `Attendu : /ready de l'application en HTTP 200 derrière dev-lb. Constaté : ${seen(r)}${r.json?.reason ? ` (${r.json.reason})` : ''}. Le fichier d'environnement désigne-t-il dev-db, avec le mot de passe de dev ?`);
    }
  },
  {
    id: 'ready-verifie-par-ansible',
    label: 'un passage de deploy.yml interroge /ready et obtient 200 (le check le lance avec -v)',
    run: async () => {
      const r = await playbook('deploy.yml', ['-v']);
      assert(r.code === 0, `Attendu : un passage de deploy.yml sans erreur. Constaté : ${r.why}.`);
      const verified = /"status": 200[\s\S]{0,4000}?"url": "http:\/\/[^"]*\/ready"|"url": "http:\/\/[^"]*\/ready"[\s\S]{0,4000}?"status": 200/.test(r.stdout);
      assert(verified, 'Attendu : une tâche uri sur http://localhost:8080/ready, au statut 200, dans le passage. Constaté : aucune. Ajoute la tâche de contrôle en fin de playbook.');
    }
  }
]);

export const hints = [
  'Que montre ansible-playbook deploy.yml -v pour la dernière tâche : url, status, attempts ?',
  'uri fait la requête depuis le serveur : localhost y désigne le serveur lui-même. until: rejoue la tâche tant que la condition est fausse, retries: fois au plus.',
  'ansible.builtin.uri: avec url: http://localhost:8080/ready ; au niveau de la tâche : register: ready, retries: 15, delay: 2, until: ready.status == 200.'
];

export const points = 40;
