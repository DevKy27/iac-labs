import { assert } from '@othila-academy/lab';
import { hostVars } from '../../shared/ansible.mjs';
import { deployedPassword, trackedFilesWith, vaultFiles } from '../../shared/secrets.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Chiffrer les secrets d’Ansible';
export const explain = 'Le fichier chiffré est commité. Qu’apprend encore un attaquant qui clone ton dépôt ?';
export const instructions = `Depuis project/ansible/ :
  1. le mot de passe du vault, hors de Git (.vault-pass est déjà dans .gitignore) :
       printf '%s\\n' 'un-mot-de-passe-de-lab' > .vault-pass ; chmod 600 .vault-pass
     et dans ansible.cfg, section [defaults] : vault_password_file = .vault-pass
  2. group_vars/web/vault.yml, les mots de passe des trois bases :
       vault_db_passwords:
         dev: lab-dev-password
         test: lab-test-password
         prod: lab-prod-password
     puis : ansible-vault encrypt group_vars/web/vault.yml ; cat group_vars/web/vault.yml
  3. dans group_vars/dev.yml (puis test, prod) : db_password: "{{ vault_db_passwords.dev }}"
  4. ansible-playbook site.yml : changed=0, rien n'a bougé sur les serveurs. Commite.
Relire ou modifier le fichier chiffré : ansible-vault view (ou EDITOR="code --wait" ansible-vault edit) group_vars/web/vault.yml

À expliquer (npx lab submit securite vault) : le fichier chiffré est commité. Qu'apprend encore un attaquant qui clone ton dépôt ?`;

export const checks = avecIndice('securite', 'vault', [
  {
    id: 'vault-chiffre',
    label: 'un fichier de project/ansible/ est chiffré par Ansible Vault, et Ansible le déchiffre (.vault-pass)',
    run: async () => {
      const files = await vaultFiles();
      assert(files.length > 0, 'Attendu : un fichier chiffré ($ANSIBLE_VAULT;…) sous project/ansible/. Constaté : aucun. ansible-vault encrypt group_vars/web/vault.yml.');
      await hostVars('prod-web-1');
    }
  },
  {
    id: 'ansible-sans-clair',
    label: 'aucun fichier de project/ansible/ que Git suivrait ne contient le mot de passe d’une base',
    run: async () => {
      for (const env of ['dev', 'test', 'prod']) {
        const password = await deployedPassword(`${env}-web-1`);
        const files = (await trackedFilesWith(password)).filter((f) => f.startsWith('project/ansible/'));
        assert(files.length === 0, `Attendu : le mot de passe de ${env} nulle part en clair sous project/ansible/. Constaté : ${files.join(', ')}. Range-le dans group_vars/web/vault.yml, chiffré.`);
      }
    }
  }
]);

export const hints = [
  'Que montre cat group_vars/web/vault.yml : du texte lisible, ou $ANSIBLE_VAULT;1.1;AES256 ? Et ansible-inventory --host prod-web-1 --playbook-dir . ?',
  'Un fichier de group_vars/web/ s’applique à tout le groupe web ; une variable peut en citer une autre : db_password: "{{ vault_db_passwords.prod }}".',
  '.vault-pass et vault_password_file = .vault-pass ; group_vars/web/vault.yml avec vault_db_passwords (dev, test, prod) ; ansible-vault encrypt ; db_password: "{{ vault_db_passwords.<env> }}" dans chaque group_vars/<env>.yml.'
];

export const points = 40;
