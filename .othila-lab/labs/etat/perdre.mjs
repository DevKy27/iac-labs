import { envPath } from '../../shared/terraform.mjs';
import { requireStateDb } from '../../shared/state.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Sans state, Terraform ne sait plus rien';
export const explain = 'Le mot de passe de la base est déclaré sensitive : pourquoi est-il quand même en clair dans le state ?';
export const instructions = `Dans ${envPath()}, ta production tourne, et son state est le fichier terraform.tfstate.
Que verrait Terraform s'il le perdait ? Sans toucher au vrai fichier, fais-lui lire un state vide :
  terraform plan -state=/tmp/vide.tfstate
(-state est une option ancienne, Terraform le signale : elle sert ici à l'expérience.) Compte ce qu'il veut
créer. Et si tu appliquais ce plan ?
Puis lis le vrai state, comme Terraform le lit :
  terraform state list
  terraform state show docker_container.db         le mot de passe est masqué : (sensitive value)
  grep -c lab-prod-password terraform.tfstate     et pourtant il est là, en clair
Enfin, démarre la base qui va accueillir le state :
  usine up state

À expliquer (npx lab submit etat perdre) : le mot de passe de la base est déclaré sensitive : pourquoi est-il quand même en clair dans le state ?`;

export const prediction = {
  promptId: 'iac-etat-perdre',
  question: 'On supprime terraform.tfstate, la production tourne toujours. Que propose terraform plan ?',
  choices: ['rien : il relit Docker et retrouve tout', 'de tout créer, comme si rien n’existait', 'de tout détruire'],
  expected: 'de tout créer, comme si rien n’existait'
};

export const checks = avecIndice('etat', 'perdre', [
  {
    id: 'tfstate-db-repond',
    label: 'tfstate-db répond depuis le devcontainer',
    run: async () => requireStateDb()
  }
]);

export const hints = [
  'Le check ne demande qu’une chose : la base du state démarrée. L’expérience, elle, est pour toi.',
  'usine up state démarre tfstate-db et attend qu’elle soit saine ; psql "$PG_CONN_STR" -c "select 1" le confirme.',
  'usine up state ; puis psql "$PG_CONN_STR" -c "select 1" doit répondre 1. Si ça échoue : usine attach, puis relance.'
];

export const points = 20;
