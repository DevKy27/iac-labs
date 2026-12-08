export const title = 'Démarrage';
export const steps = ['poste', 'fork', 'prestataire', 'indice'];
export const duration = '25 min';
export const summary = `Vous êtes l'équipe d'exploitation de l'agglomération de Valmorin. Le service de réservation des médiathèques
tourne sur une infrastructure montée à la main par un prestataire, qui est parti. Il reste un script,
infra/legacy/provision.sh, et personne ne sait le relancer sans casse. Vendredi 16 h, dev, test et prod se
reconstruiront depuis votre dépôt, en une commande. La preuve, la même pendant trois jours : usine down, puis
usine rebuild, et terraform plan n'annonce plus aucun changement.

Ce premier lab ne rapporte presque rien : il vérifie votre poste, crée votre dépôt, et vous fait toucher le
serveur du prestataire. Tout tourne dans le devcontainer ; les « serveurs » sont des conteneurs, jetables. Une
seule règle pour les trois jours : si ce n'est pas dans project/, ça n'existe pas.

Ordre des gestes, important : le fork vient avant toute commande lab (le dépôt du cours devient upstream).
Chaque lab suivant commence par npx lab start <lab> : sans lui, sa durée n'est pas mesurée.
Bloqué sur une étape ? npx lab hint <lab> <étape> révèle un indice (trois niveaux, le coût est annoncé avant).`;
export const objectives = [
  'vérifier son poste avec usine doctor et le réparer si besoin',
  'forker le dépôt du cours : le cours devient upstream, votre dépôt origin',
  'lancer le script du prestataire, puis joindre son serveur en SSH et en HTTP',
  'ouvrir un indice avec npx lab hint'
];
