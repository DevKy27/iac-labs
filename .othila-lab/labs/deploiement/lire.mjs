import { assert } from '@othila-academy/lab';
import { ansible, requireFile } from '../../shared/ansible.mjs';
import { tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Relire le script du prestataire';
export const explain = 'Dans provision.sh, quelle ligne revient à Terraform, laquelle à Ansible, et laquelle disparaît ?';
export const instructions = `Relis infra/legacy/provision.sh, le script du prestataire. Pour chaque ligne, qui la remplace désormais ?
  docker network create prod-front              Terraform (quelle ressource ?) ou Ansible (quel module ?)
  docker run … --name prod-web-1 IMAGE          …
  -e DB_HOST, -e DB_USER, -e DB_PASSWORD        …
  « page d'accueil : port 8080 »                …
Puis copie le squelette du playbook et lis-le :
  cp .othila-lab/labs/deploiement/deploy.yml project/ansible/
  cd project/ansible ; export ANSIBLE_CONFIG=$PWD/ansible.cfg
  ansible-playbook deploy.yml --syntax-check
  ansible-playbook deploy.yml
Les trois tâches fournies passent : l'utilisateur (lab ansible), le réglage du service, l'archive de la version
(code et dépendances), fabriquée une fois sur le poste. Commite.

À expliquer (npx lab submit deploiement lire) : dans provision.sh, quelle ligne revient à Terraform, laquelle à Ansible, et laquelle disparaît ?`;

export const prediction = {
  promptId: 'iac-deploiement-frontiere',
  question: 'provision.sh crée un réseau, puis lance un conteneur avec le mot de passe de la base en -e. Qui reprend la création du réseau et du conteneur ?',
  choices: ['Ansible, avec ses modules Docker', 'Terraform : c’est déjà fait, dans le module plateforme', 'personne : on garde le script pour ça'],
  expected: 'Terraform : c’est déjà fait, dans le module plateforme'
};

export const checks = avecIndice('deploiement', 'lire', [
  {
    id: 'squelette-deploy',
    label: 'project/ansible/deploy.yml est en place et Ansible le lit sans erreur (--syntax-check)',
    run: async () => {
      requireFile('deploy.yml', 'cp .othila-lab/labs/deploiement/deploy.yml project/ansible/');
      const { code, stdout, stderr } = await ansible('ansible-playbook', ['deploy.yml', '--syntax-check']);
      assert(code === 0, `Attendu : ansible-playbook deploy.yml --syntax-check sans erreur. Constaté : ${tail(stderr || stdout, 6)}`);
    }
  }
]);

export const hints = [
  'Le module plateforme crée déjà réseaux et serveurs : que reste-t-il à faire sur un serveur, une fois créé ?',
  'Ce qui crée ou détruit une machine revient à Terraform ; ce qui se passe dans la machine (fichiers, services) revient à Ansible.',
  'docker network create : docker_network ; docker run : docker_container ; -e DB_… : un fichier d’environnement écrit par Ansible ; le port 8080 : le service démarré par Ansible. cp .othila-lab/labs/deploiement/deploy.yml project/ansible/.'
];

export const points = 20;
