export const title = 'Déployer avec un playbook';
export const steps = ['lire', 'code', 'environnement', 'service', 'controle', 'rejouer', 'bonus-base-injoignable'];
export const duration = '45 min';
export const summary = `Commence par : npx lab start deploiement (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup deploiement, usine rebuild, puis lis docs/corrections/ansible.md.

Les serveurs de dev sont joignables et ont un compte applicatif. Il reste à y déployer l'application, tâche après
tâche : le code, son fichier d'environnement, le service, et une vérification. Sur dev seulement : les autres
environnements attendront le lab roles.

Frontière avec Terraform : Terraform a créé le serveur (le conteneur, ses réseaux) ; Ansible configure ce qui
tourne dedans. Ce que le script du prestataire mélangeait (docker run et ses -e DB_PASSWORD) se répartit entre
les deux.

Anatomie d'une tâche : un nom (ce que l'on veut obtenir, dit en français), un module (ansible.builtin.…), ses
arguments, et parfois des mots-clés de tâche (become, register, until, delegate_to). Un module renvoie ok (rien à
faire), changed (il a agi) ou failed. Un script Bash ne sait pas dire « rien à faire » : il refait tout, à chaque
fois. shell et command non plus, sauf si on leur dit quand s'abstenir (creates:, changed_when:).

Fourni : deploy.yml, en squelette (tâches nommées, dans l'ordre), à copier à la première étape. Les quatre tâches
à écrire sont en commentaire : à chaque étape, retire les « # » d'une tâche, puis complète-la. Les valeurs sont en
dur, mot de passe de la base compris : c'est une dette, que les labs roles et securite rembourseront.
Commandes, depuis project/ansible/ (export ANSIBLE_CONFIG=$PWD/ansible.cfg) :
  ansible-playbook deploy.yml --syntax-check ; ansible-lint deploy.yml ; ansible-playbook deploy.yml

Étapes lire à rejouer : le socle. Étape bonus-base-injoignable : facultative.
Après npx lab catchup deploiement : usine rebuild.`;
export const objectives = [
  'répartir entre Terraform et Ansible ce que faisait le script du prestataire',
  'déployer l’application sur dev avec un playbook, une tâche à la fois',
  'vérifier le service depuis le playbook, et obtenir un second passage sans changement'
];
