import { assert } from '@othila-academy/lab';
import { appCommit, requireFile } from '../../shared/ansible.mjs';
import { get, seen } from '../../shared/http.mjs';
import { attach } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Démarrer le service';
export const explain = 'Que se passerait-il si tu écrivais state: restarted plutôt que started ?';
export const instructions = `Retire les « # » de la tâche « Service démarré » et complète-la : le module qui pilote un service, le service
reservations, dans l'état démarré. Exemple complet d'une tâche voisine :
    - name: Serveur SSH démarré
      ansible.builtin.service:
        name: ssh
        state: started
Puis :
  ansible-playbook deploy.yml
  curl -s http://dev-lb/version
Le commit affiché est celui du dernier commit qui a touché app/ : git log -1 -- ../../app.

À expliquer (npx lab submit deploiement service) : que se passerait-il si tu écrivais state: restarted plutôt que started ?`;

export const checks = avecIndice('deploiement', 'service', [
  {
    id: 'version-dev',
    label: 'dev-lb sert /version : le service reservations, au commit de app/',
    run: async () => {
      requireFile('deploy.yml');
      await attach();
      const r = await get('http://dev-lb/version');
      assert(r.json?.service === 'reservations', `Attendu : /version de l'application derrière dev-lb. Constaté : ${r.ok ? r.body.split('\n')[0].slice(0, 100) : seen(r)}. ansible-playbook deploy.yml ; si le service ne démarre pas : ansible dev -b -m ansible.builtin.command -a "tail /var/log/reservations/reservations.log".`);
      const commit = await appCommit();
      assert(r.json.commit === commit, `Attendu : commit ${commit.slice(0, 7)}. Constaté : ${String(r.json.commit).slice(0, 7)}.`);
    }
  }
]);

export const hints = [
  'Que répond curl -s http://dev-lb/ : encore la page d’attente ? Que dit la tâche du service dans le récapitulatif ?',
  'Le module service démarre un service par son script (/etc/init.d/reservations) ; il lit l’utilisateur et le fichier d’environnement, posés par les tâches précédentes.',
  'ansible.builtin.service: avec name: reservations et state: started ; puis ansible-playbook deploy.yml et curl -s http://dev-lb/version.'
];

export const points = 30;
