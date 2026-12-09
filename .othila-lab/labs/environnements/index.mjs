export const title = 'Environnements';
export const steps = ['module', 'trois-envs', 'promotion', 'bonus-workspaces'];
export const duration = '1 h 45';
export const summary = `Commence par : npx lab start environnements (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup environnements, usine rebuild, puis lis docs/corrections/etat.md.

Valmorin veut un environnement de développement et un environnement de test, identiques à la production, en plus
petit. Copier le dossier de la production ne marche pas : tout y est écrit pour prod (les noms, le port, le
state). Un module est un dossier de code Terraform qui reçoit des entrées (variable) et rend des sorties (output) ;
on l'appelle autant de fois qu'il le faut, avec des valeurs différentes. Ici, le module plateforme décrit toute la
plateforme d'un environnement ; chaque environnement est un petit dossier racine qui l'appelle.

  project/infra/modules/plateforme/     le module : réseaux, serveurs, base, répartiteur
  project/infra/envs/dev/               1 serveur, port 18081, state dans le schéma dev de tfstate-db
  project/infra/envs/test/              1 serveur, port 18082, schéma test
  project/infra/envs/prod/              2 serveurs, port 18080, schéma prod

Un dossier par environnement, c'est un state, un backend et des valeurs par environnement, lisibles d'un coup
d'œil. Les workspaces (terraform workspace) partagent au contraire un seul dossier et un seul code entre plusieurs
states : plus court, mais rien dans le code ne dit quel environnement on touche (étape bonus). Un changement se
promeut : appliqué en dev, puis en test, puis en prod, avec le même module.

Étapes module à promotion : le socle. Étape bonus-workspaces : facultative.
Après npx lab catchup environnements : usine rebuild.`;
export const objectives = [
  'constater qu’une copie de la production n’est pas un nouvel environnement',
  'factoriser la production dans un module, sans la détruire (moved)',
  'créer dev et test avec le même module, chacun son state',
  'promouvoir un changement de dev vers prod, et vérifier l’isolation des environnements'
];
