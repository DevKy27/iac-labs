import { assert } from '@othila-academy/lab';
import { ROOT, run, tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Bonus : un code au format';
export const explain = 'À quoi sert un format imposé par l’outil, dans une équipe ?';
export const instructions = `Facultatif. terraform fmt met le code au format de Terraform (alignements, indentation). En équipe, un diff ne
montre alors que de vrais changements.
  terraform fmt -check -recursive project/infra ; echo $?     0 : rien à reformater
  terraform fmt -recursive project/infra                       reformate
Puis lis le plan en JSON : combien de ressources docker_container y vois-tu ?
  terraform -chdir=project/infra/envs/prod plan -out=p.tfplan ; terraform -chdir=project/infra/envs/prod show -json p.tfplan | jq '[.resource_changes[] | select(.type == "docker_container")] | length'
  rm project/infra/envs/prod/p.tfplan

À expliquer (npx lab submit premier-plan bonus-fmt) : à quoi sert un format imposé par l'outil, dans une équipe ?`;

export const checks = avecIndice('premier-plan', 'bonus-fmt', [
  {
    id: 'fmt-propre',
    label: 'terraform fmt -check ne trouve rien à reformater dans project/infra',
    run: async () => {
      const { code, stdout, stderr } = await run('terraform', ['fmt', '-check', '-recursive', 'project/infra'], { cwd: ROOT });
      assert(code === 0, `Attendu : rien à reformater. Constaté : ${tail(stdout || stderr) || `code ${code}`}. terraform fmt -recursive project/infra.`);
    }
  }
]);

export const hints = [
  'terraform fmt -check liste les fichiers qui ne sont pas au format.',
  'Sans -check, terraform fmt les réécrit lui-même.',
  'terraform fmt -recursive project/infra, puis commite.'
];

export const points = 10;
