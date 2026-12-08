export const title = 'Premier plan';
export const steps = ['relancer', 'provider', 'serveur', 'recommencer', 'bonus-fmt'];
export const duration = '1 h 15';
export const summary = `Commence par : npx lab start premier-plan (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup premier-plan, usine rebuild, puis lis docs/corrections/demarrage.md.

Le script du prestataire dit comment faire, étape par étape : créer un réseau, puis un serveur. C'est de
l'impératif. Il marche une fois, et la seconde il casse : il ne sait pas ce qui existe déjà. L'infrastructure en
code (IaC) prend le problème à l'envers : vous décrivez ce qui doit exister, dans des fichiers versionnés, et
l'outil calcule ce qu'il faut créer, modifier ou détruire pour y arriver. C'est du déclaratif. Relancé dix fois,
il ne fait rien de plus, puisque tout est déjà conforme : c'est l'idempotence.

Terraform lit des fichiers .tf. Un provider traduit les ressources décrites en appels à une API : ici le provider
Docker (kreuzwerker/docker), dont les « serveurs » sont des conteneurs. Sur un cloud, le même code déclarerait des
machines virtuelles et des réseaux virtuels, avec le provider du cloud. Les quatre commandes :
  terraform init      prépare le dossier, installe le provider
  terraform plan      compare le code, le state et la réalité, et annonce les changements, sans rien toucher
  terraform apply     applique le plan, après confirmation
  terraform destroy   détruit tout ce que ce code a créé
Le state (terraform.tfstate) est la mémoire de Terraform : ce qu'il a créé, avec les identifiants. Il ne se
commite jamais (il est dans .gitignore). Ce que plan promet : ce que Terraform va faire à ce qu'il connaît. Ce
qu'il ne promet pas : que l'application marchera, ni ce que quelqu'un a créé à la main hors de son state.

Ton code vit dans project/infra/envs/prod/ : un seul environnement, la production, jusqu'au lab environnements.
Étapes relancer à recommencer : le socle. Étape bonus-fmt : facultative.
Après npx lab catchup premier-plan : usine rebuild.`;
export const objectives = [
  "constater qu'un script impératif ne se relance pas, et nettoyer ce qu'il a créé",
  'déclarer le provider Docker et sa version, et initialiser le dossier',
  'décrire un réseau, une image et un serveur, lire le plan, appliquer',
  'détruire puis recréer à l’identique depuis le code'
];
