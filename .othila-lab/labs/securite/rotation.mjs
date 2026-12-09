import { assert } from '@othila-academy/lab';
import { hostsOf, inventory } from '../../shared/ansible.mjs';
import { get, seen } from '../../shared/http.mjs';
import { attach } from '../../shared/serveurs.mjs';
import { resources } from '../../shared/terraform.mjs';
import { ANCIENS, deployedPassword, login, trackedFilesWith } from '../../shared/secrets.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Faire tourner le secret';
export const explain = 'Pourquoi l’ordre compte-t-il : la base d’abord, puis Ansible, puis Terraform ?';
export const instructions = `lab-prod-password a fui (il est dans l'historique d'un dépôt public). Choisis un nouveau mot de passe de LAB pour
la base de prod, puis pose-le partout, dans cet ordre :
  1. la base : docker exec prod-db psql -U reservations -d reservations -c "ALTER ROLE reservations PASSWORD '<nouveau>'"
     (/ready passe au rouge sur prod : l'application a encore l'ancien) ;
  2. Ansible : ansible-vault edit group_vars/web/vault.yml (prod: <nouveau>), puis ansible-playbook site.yml :
     le gabarit change, le handler redémarre les serveurs de prod, /ready repasse au vert ;
  3. Terraform : project/infra/envs/prod/secrets.auto.tfvars, puis terraform apply. La base est recréée (sa variable
     d'environnement a changé) ; son volume garde les données et le nouveau mot de passe.
Vérifie que l'ancien est refusé :
  docker run --rm --network prod-back -e PGPASSWORD=lab-prod-password postgres:18-alpine psql -h prod-db -U reservations -c "select 1"

À expliquer (npx lab submit securite rotation) : pourquoi l'ordre compte-t-il : la base d'abord, puis Ansible, puis Terraform ?`;

export const checks = avecIndice('securite', 'rotation', [
  {
    id: 'ancien-refuse',
    label: 'prod-db refuse l’ancien mot de passe (lab-prod-password) et accepte celui des serveurs de prod',
    run: async () => {
      const old = await login('prod', ANCIENS.prod);
      assert(old === 'refuse', `Attendu : lab-prod-password refusé par prod-db. Constaté : ${old === 'accepte' ? 'accepté' : old}. ALTER ROLE reservations PASSWORD '…', sur prod-db.`);
      const current = await deployedPassword('prod-web-1');
      const now = await login('prod', current);
      assert(now === 'accepte', `Attendu : le mot de passe des serveurs de prod accepté par prod-db. Constaté : ${now}. ansible-vault edit, puis ansible-playbook site.yml.`);
    }
  },
  {
    id: 'nouveau-partout',
    label: 'le nouveau mot de passe est celui du state de prod, nulle part en clair dans project/, et /ready est vert partout',
    run: async () => {
      const current = await deployedPassword('prod-web-1');
      const db = (await resources('prod')).find((r) => r.type === 'docker_container' && r.values.name === 'prod-db');
      assert(db, 'Attendu : prod-db dans le state de prod. Constaté : absent. terraform apply.');
      assert((db.values.env ?? []).includes(`POSTGRES_PASSWORD=${current}`), 'Attendu : le state de prod connaît le nouveau mot de passe. Constaté : il en garde un autre. secrets.auto.tfvars, puis terraform -chdir=project/infra/envs/prod apply.');
      const files = await trackedFilesWith(current);
      assert(files.length === 0, `Attendu : le nouveau mot de passe nulle part en clair dans project/. Constaté : ${files.join(', ')}.`);
      await attach();
      for (const host of hostsOf(await inventory(), 'web')) {
        const r = await get(`http://${host}:8080/ready`);
        assert(r.status === 200 && r.json?.status === 'ready', `Attendu : /ready vert sur ${host}. Constaté : ${seen(r)}${r.json?.reason ? ` (${r.json.reason})` : ''}. ansible-playbook site.yml.`);
      }
    }
  }
]);

export const hints = [
  'Que disent /ready (sa raison) et la connexion avec l’ancien mot de passe ? Lequel des trois endroits n’a pas encore le nouveau ?',
  'POSTGRES_PASSWORD ne sert qu’à la création de la base : changer la variable ne change pas le mot de passe d’une base qui existe. ALTER ROLE, si.',
  'ALTER ROLE dans prod-db ; prod: <nouveau> dans le vault, ansible-playbook site.yml ; db_password = "<nouveau>" dans envs/prod/secrets.auto.tfvars, terraform apply.'
];

export const points = 50;
