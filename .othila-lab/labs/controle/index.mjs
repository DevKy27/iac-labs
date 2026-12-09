export const title = 'Contrôle';
export const steps = ['validations', 'garde-fou', 'tests', 'bonus-hook'];
export const duration = '1 h';
export const summary = `Commence par : npx lab start controle (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup controle, usine rebuild, puis lis docs/corrections/environnements.md.

Jusqu'ici, rien ne dit que le code est juste avant de l'appliquer : on le découvre en production. Les contrôles
de l'infrastructure en code s'empilent, du moins cher au plus cher :
  terraform fmt -check     la forme
  terraform validate       la syntaxe et les types
  TFLint                   les mauvaises pratiques (project/.tflint.hcl)
  validation, précondition, postcondition     les règles écrites dans le code, vérifiées à chaque plan
  terraform test           des scénarios, en mode plan : rien n'est créé
  le plan relu             en revue de code, par un humain
  le contrôle après apply  les checks de ces labs, la supervision
usine verify enchaîne les cinq premiers, plus ansible-lint et Trivy quand ils auront de quoi lire. Au module
CI/CD, c'est le pipeline qui le lancera, à chaque commit.

Étapes validations à tests : le socle. Étape bonus-hook : facultative.
Après npx lab catchup controle : usine rebuild.`;
export const objectives = [
  'constater qu’un fichier de valeurs fautif passe le plan, puis le faire refuser par des validations',
  'écrire un garde-fou : la base n’est jamais publiée',
  'compléter deux tests terraform test et faire passer usine verify'
];
