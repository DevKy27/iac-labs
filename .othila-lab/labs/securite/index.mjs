export const title = 'Sécurité';
export const steps = ['trouver', 'vault', 'tfvars', 'rotation', 'conformite', 'runbook', 'bonus-exception'];
export const duration = '1 h 05';
export const summary = `Commence par : npx lab start securite (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup securite, puis lis docs/corrections/roles.md et suis sa
section « Reprendre au lab securite » (le vault et les mots de passe ne voyagent pas avec Git).

Le mot de passe de la base, posé en clair au lab dependances, a fait du chemin : terraform.tfvars, le state, les
group_vars d'Ansible, le fichier d'environnement de chaque serveur. Ton dépôt est public. Ce lab sort les secrets
du code, les fait tourner, contrôle la conformité d'un code d'infrastructure et écrit le plan de sécurisation.

Où vivent les secrets : jamais dans le dépôt en clair. Chiffrés dans le dépôt (Ansible Vault, SOPS), ou hors du
dépôt (un fichier ignoré par Git, une variable d'environnement, un coffre : Vault de HashiCorp, Azure Key Vault,
les secrets du pipeline). sensitive = true masque une valeur dans les sorties de Terraform, pas dans le state : le
state contient tout, en clair ; c'est le backend qu'il faut protéger (accès, chiffrement au repos, sauvegardes).
Faire tourner un secret (rotation) : en poser un nouveau partout, puis vérifier que l'ancien est refusé.
Le scan statique (Trivy) lit le code sans l'exécuter : rapide, mais il ne voit que ce qu'il sait reconnaître, et
pas l'historique Git. La politique en code (OPA, Sentinel, les règles de Trivy) écrit les règles de l'équipe.
Les outils eux-mêmes peuvent être compromis : on les épingle par condensat (sha256), comme les images du cours.

Les deux secrets de ce lab sont des secrets de LAB : le mot de passe du vault est de ton choix ; celui de la base,
après rotation, aussi. Aucun n'a de valeur hors du cours.

Étapes trouver à runbook : le socle. Étape bonus-exception : facultative.
Après npx lab catchup securite : voir docs/corrections/roles.md, « Reprendre au lab securite ».

Inspiré du lab \`vault/chiffrer-fichier-variable\` du catalogue \`ansible-training\` de Stéphane Robert — blog.stephane-robert.info — adapté.
Pour aller plus loin, après le cours : https://github.com/stephrobert/ansible-training`;
export const objectives = [
  'retrouver un secret partout où il a fuité, y compris dans le state',
  'chiffrer les secrets d’Ansible avec Vault et sortir celui de Terraform du dépôt',
  'faire tourner le mot de passe de la base de production, l’ancien refusé',
  'corriger un code d’infrastructure jusqu’à ce que Trivy ne trouve plus de défaut élevé',
  'écrire le plan de sécurisation de l’équipe'
];
