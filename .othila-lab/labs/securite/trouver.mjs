import { assert } from '@othila-academy/lab';
import { sections } from '../../shared/secrets.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Où est le mot de passe ?';
export const explain = 'Pourquoi retirer le mot de passe du dépôt aujourd’hui ne suffit-il pas à le protéger ?';
export const instructions = `Retrouve le mot de passe de la base de prod (lab-prod-password) partout où il vit :
  grep -rn lab-prod-password project/                                   le code
  terraform -chdir=project/infra/envs/prod state pull | grep -n password   le state
  ansible prod -b -m ansible.builtin.command -a "grep PASSWORD /etc/reservations/reservations.env"  les serveurs
  git log --oneline -S lab-prod-password                                l'historique
Puis le détecteur de secrets, avec la règle du cours (infra/trivy-secret.yaml) :
  trivy fs --scanners secret --secret-config infra/trivy-secret.yaml --skip-dirs .othila-lab,docs,node_modules .
Il en trouve un de plus : celui du prestataire, dans infra/legacy/. Commence project/runbooks/SECURITE.md, avec une
section « ## Secrets » : chaque endroit où le mot de passe vit, et ce que tu en feras.

À expliquer (npx lab submit securite trouver) : pourquoi retirer le mot de passe du dépôt aujourd'hui ne suffit-il pas à le protéger ?`;

export const prediction = {
  promptId: 'iac-securite-ou-est-le-secret',
  question: 'Le mot de passe de la base de prod : en combien d’endroits ton projet et ton infrastructure le gardent-ils en clair ?',
  choices: ['un : terraform.tfvars', 'deux : terraform.tfvars et group_vars', 'au moins quatre : tfvars, group_vars, le state, les serveurs (et l’historique Git)'],
  expected: 'au moins quatre : tfvars, group_vars, le state, les serveurs (et l’historique Git)'
};

export const checks = avecIndice('securite', 'trouver', [
  {
    id: 'section-secrets',
    label: 'project/runbooks/SECURITE.md existe, avec une section Secrets',
    run: async () => {
      const found = sections('project/runbooks/SECURITE.md');
      assert(found, 'Attendu : project/runbooks/SECURITE.md. Constaté : absent.');
      assert(found.some((s) => s.startsWith('secrets')), `Attendu : une section « ## Secrets ». Constaté : ${found.join(', ') || 'aucune section'}.`);
    }
  }
]);

export const hints = [
  'Combien de lignes renvoient grep et trivy ? Le state est-il dans un fichier du poste, ou ailleurs ?',
  'Le state vit dans tfstate-db (lab etat) : terraform state pull l’affiche ; git log -S cherche un texte dans tout l’historique.',
  'project/runbooks/SECURITE.md : un titre, puis « ## Secrets » et une liste : terraform.tfvars, le state, group_vars, les serveurs, l’historique Git, infra/legacy/provision.sh.'
];

export const points = 20;
