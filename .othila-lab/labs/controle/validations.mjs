import { assert } from '@othila-academy/lab';
import { plan, requireNoChanges } from '../../shared/terraform.mjs';
import { ROOT } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const FAUTIF = `${ROOT}.othila-lab/labs/controle/fautif.tfvars`;

export const title = 'Un fichier de valeurs fautif';
export const explain = 'Pourquoi la validation est-elle écrite dans le module, et pas dans chaque environnement ?';
export const instructions = `Un collègue propose ce fichier de valeurs pour dev : lis .othila-lab/labs/controle/fautif.tfvars. Applique-le, en dev :
  terraform -chdir=project/infra/envs/dev apply -var-file=$PWD/.othila-lab/labs/controle/fautif.tfvars
Rien ne l'a empêché. Que sont devenus dev-web-1 et dev-lb ? (docker ps -a --filter name=dev- ; docker logs dev-lb)
Dans le module (variables.tf), ajoute une validation à deux variables :
  variable "web_count" { … validation { condition = …, error_message = "…" } }     entre 1 et 5
  variable "lb_port"   { … validation { … } }                                       entre 18000 et 18999
Le message dit quoi faire, en français. Puis :
  terraform -chdir=project/infra/envs/dev plan -var-file=$PWD/.othila-lab/labs/controle/fautif.tfvars    refusé
  terraform -chdir=project/infra/envs/dev apply                                                         dev rétabli

À expliquer (npx lab submit controle validations) : pourquoi la validation est-elle écrite dans le module, et pas dans chaque environnement ?`;

export const prediction = {
  promptId: 'iac-controle-fautif',
  question: 'Un tfvars avec zéro serveur web et le répartiteur sur le port 80 : que fait terraform plan ?',
  choices: ['il le refuse : zéro serveur n’a pas de sens', 'il l’accepte : rien dans le code ne l’interdit', 'il échoue sur le port 80'],
  expected: 'il l’accepte : rien dans le code ne l’interdit'
};

export const checks = avecIndice('controle', 'validations', [
  {
    id: 'fautif-refuse',
    label: 'le plan de dev avec fautif.tfvars est refusé par une validation de variable',
    run: async () => {
      const r = await plan('dev', [`-var-file=${FAUTIF}`]);
      assert(r.code === 1 && /Invalid value for (input )?variable/.test(r.stderr), `Attendu : terraform plan refuse fautif.tfvars (Invalid value for variable). Constaté : ${r.code === 1 ? r.summary : r.summary || `code ${r.code}`}.`);
    }
  },
  {
    id: 'dev-retabli',
    label: 'dev est rétabli : terraform plan n’annonce aucun changement',
    passesOnStart: true,
    run: async () => requireNoChanges('dev')
  }
]);

export const hints = [
  'Une validation se déclare dans le bloc de la variable, dans le module : une condition, et un message.',
  'validation { condition = var.web_count >= 1 && var.web_count <= 5, error_message = "…" } ; même chose pour lb_port.',
  'Dans modules/plateforme/variables.tf : validation { condition = var.web_count >= 1 && var.web_count <= 5 ; error_message = "web_count entre 1 et 5." } et validation { condition = var.lb_port >= 18000 && var.lb_port <= 18999 ; … } ; puis apply en dev.'
];

export const points = 30;
