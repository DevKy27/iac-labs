export const title = 'Dépendances';
export const steps = ['reseaux', 'base', 'repartiteur', 'croissance', 'bonus-protection'];
export const duration = '1 h 15';
export const summary = `Commence par : npx lab start dependances (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup dependances, usine rebuild, puis lis docs/corrections/variables.md.

La production de Valmorin a trois étages : un répartiteur de charge devant les serveurs web, les serveurs web, et
une base PostgreSQL derrière eux. Deux réseaux les séparent : front (le répartiteur et les serveurs web) et back
(les serveurs web et la base). La base n'est jamais sur front, et aucun de ses ports n'est publié : seul un
serveur web peut la joindre. Sur un cloud, ce serait un réseau virtuel à deux sous-réseaux, un groupe de sécurité,
un équilibreur de charge et un disque.

Terraform ordonne lui-même les créations : quand une ressource fait référence à une autre
(docker_network.back.name), il crée d'abord celle qu'elle référence. C'est une dépendance implicite. depends_on
déclare une dépendance qu'aucune référence ne porte : c'est rare, et à justifier. Le bloc lifecycle règle le cycle
de vie d'une ressource : prevent_destroy (refuser de la détruire), create_before_destroy (remplacer sans trou).

Le mot de passe de la base est une variable, en clair dans terraform.tfvars. C'est une dette, voulue : elle se
retrouvera dans le state (lab etat), et ne sera remboursée qu'au lab securite.

Étapes reseaux à croissance : le socle. Étape bonus-protection : facultative.
Après npx lab catchup dependances : usine rebuild.

Inspiré du lab \`first-infra/virtual-network\` du catalogue \`terraform-dsoxlab-training\` de Stéphane Robert — blog.stephane-robert.info — adapté.
Pour aller plus loin, après le cours : https://github.com/stephrobert/terraform-dsoxlab-training`;
export const objectives = [
  'séparer les serveurs sur deux réseaux, dont un interne',
  'ajouter une base de données isolée, avec son volume, que seuls les serveurs web joignent',
  'générer la configuration du répartiteur à partir de la liste des serveurs',
  'lire dans un plan ce qu’entraîne l’ajout d’un serveur'
];
