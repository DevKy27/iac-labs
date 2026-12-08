import { assert } from '@othila-academy/lab';
import { envPath } from '../../shared/terraform.mjs';
import { localStateFiles, requirePgBackend } from '../../shared/state.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Un state partagé, verrouillé';
export const explain = 'Que se serait-il passé, sans verrou, si les deux apply avaient tourné en même temps ?';
export const instructions = `Toujours dans ${envPath()}. Après la migration, Terraform a vidé terraform.tfstate, mais
terraform.tfstate.backup contient toujours tout :
  grep -c lab-prod-password terraform.tfstate.backup
Supprime les deux fichiers : le state de référence est maintenant dans tfstate-db.
Le verrou : ouvre un second terminal (+ dans le panneau du terminal), lui aussi dans ${envPath()}.
  terminal 1 : terraform apply -var web_count=3     un vrai changement : sans lui, apply n'a rien à demander et
                                                    rend le verrou aussitôt. Ne réponds pas encore.
  terminal 2 : terraform plan           « Error acquiring the state lock » : qui, depuis quand, quelle opération
Réponds no dans le terminal 1 (la production reste à deux serveurs), puis relance le plan du terminal 2 : il passe.
Le state se lit aussi en SQL, comme n'importe quelle donnée :
  psql "$PG_CONN_STR" -c "select id, name, length(data) from prod.states"
  psql "$PG_CONN_STR" -Atc "select data from prod.states where name = 'default'" | jq '.resources[].type'

À expliquer (npx lab submit etat partager) : que se serait-il passé, sans verrou, si les deux apply avaient tourné en même temps ?`;

export const checks = avecIndice('etat', 'partager', [
  {
    id: 'aucun-state-local',
    label: 'plus aucun fichier terraform.tfstate* dans project/infra/envs/prod/ : le state n’est que dans tfstate-db',
    run: async () => {
      requirePgBackend('prod');
      const left = localStateFiles('prod');
      assert(left.length === 0, `Attendu : aucun state sur le poste. Constaté : ${left.join(', ')} dans ${envPath()} (le .backup contient le mot de passe en clair). Supprime-les : rm ${envPath()}terraform.tfstate*`);
    }
  }
]);

export const hints = [
  'Deux fichiers restent après la migration : l’un est vide, l’autre est une sauvegarde complète.',
  'rm project/infra/envs/prod/terraform.tfstate project/infra/envs/prod/terraform.tfstate.backup ; terraform plan lit toujours la production, depuis tfstate-db.',
  'rm project/infra/envs/prod/terraform.tfstate*, puis terraform -chdir=project/infra/envs/prod plan : No changes. Le verrou : terraform apply sans répondre dans un terminal, terraform plan dans un autre.'
];

export const points = 30;
