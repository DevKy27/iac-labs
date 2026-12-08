export const title = 'Rôles et environnements';
export const steps = ['role', 'gabarit', 'handler', 'group-vars', 'trois-envs', 'bonus-etiquettes'];
export const duration = '55 min';
export const summary = `Commence par : npx lab start roles (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup roles, usine rebuild, puis lis docs/corrections/deploiement.md.

deploy.yml marche, mais pour dev seulement : la base, son mot de passe, tout y est écrit en dur. Le lancer sur prod
configure mal la production. Ce lab range la configuration dans un rôle, et la décline par environnement, comme le
module plateforme l'a fait pour l'infrastructure.

Un rôle regroupe ce qui configure un service, dans une arborescence fixe : tasks/ (les tâches), handlers/ (les
tâches déclenchées), templates/ (les gabarits Jinja2), defaults/ (les valeurs par défaut). Un playbook (site.yml)
dit à quels groupes appliquer quels rôles.
Précédence des variables, de la plus faible à la plus forte (extrait) : defaults du rôle, group_vars/all,
group_vars/<groupe>, host_vars/<machine>, vars du play, -e en ligne de commande. Un groupe enfant (prod) l'emporte
sur son parent (web).
Un handler est une tâche qui ne tourne que si une autre l'a notifiée : on ne redémarre que ce qui a changé.
Infrastructure mutable (ce lab : on modifie des serveurs qui durent) ou immuable (on remplace une image : le
module conteneurs) : Ansible sait faire la première, et c'est là que l'idempotence compte.

Fourni : le squelette du rôle (project/ansible/roles/reservations/, fichiers commentés), site.yml, group_vars/dev.yml
et .ansible-lint, à copier à la première étape.

Étapes role à trois-envs : le socle. Étape bonus-etiquettes : facultative.
Après npx lab catchup roles : usine rebuild.

Inspiré du lab \`ecrire-code/handlers\` du catalogue \`ansible-training\` de Stéphane Robert — blog.stephane-robert.info — adapté.
Pour aller plus loin, après le cours : https://github.com/stephrobert/ansible-training`;
export const objectives = [
  'ranger les tâches d’un playbook dans un rôle, sans rien changer sur les serveurs',
  'remplacer des valeurs en dur par un gabarit et des variables par environnement',
  'ne redémarrer que les serveurs dont la configuration a changé',
  'servir les trois environnements avec un seul rôle'
];
