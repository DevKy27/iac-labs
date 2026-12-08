export const title = 'Premiers pas avec Ansible';
export const steps = ['inventaire', 'joindre', 'utilisateur', 'banniere', 'rejouer', 'bonus-limit'];
export const duration = '40 min';
export const summary = `Commence par : npx lab start ansible (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup ansible, usine rebuild, puis lis docs/corrections/controle.md.

Terraform a créé les machines : trois environnements, des serveurs web derrière chaque répartiteur. Mais ces
serveurs sont nus : ils ne servent qu'une page d'attente. Les configurer, c'est le travail d'Ansible.

Terraform crée et détruit les machines ; Ansible configure ce qu'il y a dedans (comptes, fichiers, services).
Ansible pousse sa configuration par SSH, depuis ton poste, sans agent sur les serveurs (push) ; Puppet et Chef
font l'inverse, un agent sur chaque machine tire sa configuration d'un serveur central (pull).

Vocabulaire : l'inventaire liste les machines, rangées en groupes ; un playbook dit, groupe par groupe, quelles
tâches jouer ; une tâche appelle un module (user, copy, service…) avec des arguments ; un module décrit un état
voulu et ne change que ce qui diffère. D'où l'idempotence : un second passage n'annonce aucun changement.
Le récapitulatif d'un passage (PLAY RECAP) se lit par machine : ok (déjà conforme), changed (modifié), failed,
unreachable (SSH n'a pas pu joindre la machine).

Couture avec Terraform : l'inventaire n'est jamais écrit à la main. Le script fourni inventory/terraform.sh lit
la sortie servers de chaque environnement ; un serveur ajouté par Terraform apparaît au passage suivant.

Fourni : le squelette project/ansible/ (ansible.cfg, inventory/terraform.sh, inventory/groupes.yml, premier.yml),
à copier à la première étape. Commandes, depuis project/ansible/, après export ANSIBLE_CONFIG=$PWD/ansible.cfg :
  ansible-inventory --graph                     ce qu'Ansible a compris de l'inventaire
  ansible-playbook premier.yml --syntax-check   la forme d'un playbook, sans rien lancer
  ansible-lint premier.yml                      les fautes et les mauvaises pratiques
Une erreur de YAML ou d'indentation est la première que tu rencontreras : ces deux commandes la situent.

Étapes inventaire à rejouer : le socle. Étape bonus-limit : facultative.
Après npx lab catchup ansible : usine rebuild.

Inspiré du lab \`troubleshooting/idempotence-perfs\` du catalogue \`ansible-training\` de Stéphane Robert — blog.stephane-robert.info — adapté.
Pour aller plus loin, après le cours : https://github.com/stephrobert/ansible-training`;
export const objectives = [
  'construire l’inventaire à partir des sorties Terraform, sans adresse écrite à la main',
  'joindre les serveurs en SSH et lancer une commande ad hoc',
  'écrire un premier playbook, tâche par tâche, et obtenir un second passage sans changement'
];
