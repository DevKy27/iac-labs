import { assert } from '@othila-academy/lab';
import { requireNoChanges } from '../../shared/terraform.mjs';
import { deployedPassword, trackedFilesWith } from '../../shared/secrets.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Sortir le secret de Terraform';
export const explain = 'sensitive = true, et le mot de passe hors du dépôt : pourquoi est-il encore lisible dans le state ?';
export const instructions = `Dans chaque environnement (dev, test, prod) :
  1. retire la ligne db_password de terraform.tfvars ;
  2. mets-la dans secrets.auto.tfvars, à côté (Terraform lit tout fichier *.auto.tfvars) ;
  3. ajoute secrets.auto.tfvars au .gitignore, à la racine du dépôt.
La variable est déjà sensitive (variables.tf). Puis :
  terraform -chdir=project/infra/envs/prod plan          No changes : la valeur n'a pas changé, seulement sa place
  git status                                             aucun secrets.auto.tfvars
  terraform -chdir=project/infra/envs/prod state pull | grep -n POSTGRES_PASSWORD
Le state garde le mot de passe en clair : c'est tfstate-db qu'il faut protéger. Commite.

À expliquer (npx lab submit securite tfvars) : sensitive = true, et le mot de passe hors du dépôt : pourquoi est-il encore lisible dans le state ?`;

export const checks = avecIndice('securite', 'tfvars', [
  {
    id: 'projet-sans-clair',
    label: 'aucun fichier de project/ que Git suivrait ne contient le mot de passe d’une base',
    run: async () => {
      for (const env of ['dev', 'test', 'prod']) {
        const password = await deployedPassword(`${env}-web-1`);
        const files = await trackedFilesWith(password);
        assert(files.length === 0, `Attendu : le mot de passe de ${env} nulle part en clair dans project/. Constaté : ${files.join(', ')}. secrets.auto.tfvars, ignoré par Git.`);
      }
    }
  },
  {
    id: 'plan-sans-ecart-secrets',
    label: 'terraform plan n’annonce aucun changement dans dev, test et prod : chaque valeur est fournie',
    passesOnStart: true,
    run: async () => {
      for (const env of ['dev', 'test', 'prod']) await requireNoChanges(env);
    }
  }
]);

export const hints = [
  'Que dit git status après avoir créé secrets.auto.tfvars ? Et git check-ignore -v project/infra/envs/prod/secrets.auto.tfvars ?',
  'Terraform lit terraform.tfvars et tout *.auto.tfvars du dossier ; si la variable n’a de valeur nulle part, plan la demande (ou échoue avec -input=false).',
  'Dans chaque env : db_password = "…" dans secrets.auto.tfvars, plus rien dans terraform.tfvars ; une ligne secrets.auto.tfvars dans .gitignore ; terraform plan : No changes.'
];

export const points = 40;
