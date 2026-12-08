export const title = 'État';
export const steps = ['perdre', 'migrer', 'partager', 'derive', 'bonus-import'];
export const duration = '1 h 40';
export const summary = `Commence par : npx lab start etat (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup etat, usine rebuild, puis lis docs/corrections/dependances.md.

Le state est la mémoire de Terraform : pour chaque ressource du code, l'objet réel qui lui correspond (son
identifiant) et ses attributs, mots de passe compris. À chaque plan, Terraform compare trois choses : le code, le
state, et la réalité qu'il relit par le provider. Sans state, il ne sait plus ce qu'il a créé.

Jusqu'ici, ton state est un fichier, terraform.tfstate, sur ton poste. Personne d'autre ne peut s'en servir, rien
n'empêche deux personnes de lancer apply en même temps, et il contient le mot de passe de la base en clair. En
équipe, le state vit dans un backend distant, qui le partage et le verrouille pendant chaque opération :
  S3 (AWS, verrou natif), azurerm (un compte de stockage Azure), gcs (Google Cloud), ou pg (PostgreSQL).
Ici : pg, dans la base tfstate-db (usine up state). Un schéma par environnement, une table states.

On n'édite jamais un state à la main (terraform state et les blocs import ou moved sont faits pour ça), et on
ne le commite jamais : il contient des secrets, et Git n'a pas de verrou.

Étapes perdre à derive : le socle. Étape bonus-import : facultative.
Après npx lab catchup etat : usine rebuild (il démarre tfstate-db et lit le state qui s'y trouve).

Inspiré du lab \`aws/import-moved-drift\` du catalogue \`terraform-dsoxlab-training\` de Stéphane Robert — blog.stephane-robert.info — adapté.
Pour aller plus loin, après le cours : https://github.com/stephrobert/terraform-dsoxlab-training`;
export const objectives = [
  'constater que Terraform sans state ne sait plus ce qu’il a créé, et trouver le mot de passe en clair dans le state',
  'migrer le state de la production vers un backend partagé (pg)',
  'constater le verrou, lire le state en SQL, ne laisser aucun state sur le poste',
  'détecter une dérive avec plan et la corriger avec apply'
];
