export const title = 'Variables et sorties';
export const steps = ['parametrer', 'sorties', 'trois-serveurs', 'bonus-validation'];
export const duration = '1 h';
export const summary = `Commence par : npx lab start variables (sans lui, la durée du lab n'est pas mesurée).
Si tu n'as pas fini le lab précédent : npx lab catchup variables, usine rebuild, puis lis docs/corrections/premier-plan.md.

Ton code décrit un serveur, avec son nom écrit en dur. Pour en avoir deux, puis trois, on ne recopie pas des
blocs : on paramètre. Une variable a un type (string, number, bool, list, map…), une description et souvent une
valeur par défaut. Sa valeur se donne, de la moins prioritaire à la plus prioritaire : par défaut dans le bloc
variable, dans terraform.tfvars (lu automatiquement), dans un fichier passé par -var-file, puis par -var sur la
ligne de commande. Un local calcule une valeur une fois (un préfixe de nom, une liste de noms). Une sortie
(output) expose une valeur après apply : c'est ce que d'autres outils liront (Ansible, au J3).

Plusieurs exemplaires d'une ressource : count (une liste numérotée 0, 1, 2) ou for_each (un ensemble de clés).
Avec count, supprimer le premier décale tous les suivants ; avec for_each, chaque exemplaire garde sa clé. Ici,
for_each sur les noms des serveurs.

Étapes parametrer à trois-serveurs : le socle. Étape bonus-validation : facultative.
Après npx lab catchup variables : usine rebuild.`;
export const objectives = [
  'déclarer des variables typées, avec description et valeur par défaut, et les valoriser dans terraform.tfvars',
  'calculer les noms des serveurs dans un local, et créer les serveurs avec for_each',
  'exposer les serveurs et leurs adresses dans une sortie',
  'prévoir par un plan l’effet d’un changement de variable'
];
