# Corrigé — `ansible`

## La solution en un écran

Le squelette copié (`cp -r .othila-lab/labs/ansible/squelette project/ansible`), puis deux fichiers complétés.

`project/ansible/inventory/groupes.yml` : le groupe `web` regroupe les trois environnements. Les serveurs eux-mêmes
viennent de `inventory/terraform.sh`, qui lit la sortie `servers` de chaque environnement.

```yaml
web:
  children:
    dev:
    test:
    prod:
```

`project/ansible/premier.yml` : un play sur `dev`, deux tâches.

```yaml
- name: Préparer les serveurs de dev
  hosts: dev
  become: true
  tasks:
    - name: Utilisateur applicatif
      ansible.builtin.user:
        name: reservations
        system: true
        shell: /usr/sbin/nologin
        create_home: false

    - name: Bannière de la page d'attente
      ansible.builtin.copy:
        dest: /etc/reservations/banniere.txt
        content: "Serveur configuré par Ansible : équipe exploitation de Valmorin\n"
        mode: "0644"
```

Premier passage : `changed=2`. Second passage : `changed=0`. `curl -s http://dev-lb/` montre la bannière sous la
ligne « serveur nu ».

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| `web` vide dans `ansible-inventory --graph` | `dev:` écrit au même niveau que `children:` | deux espaces par niveau : `web` › `children` › `dev` |
| `[WARNING]: Unable to parse … terraform.sh` | le script n'est pas exécutable, ou un environnement n'a jamais été appliqué | `chmod +x inventory/terraform.sh` ; `./inventory/terraform.sh --list` |
| `no module/action detected in task` | une tâche nommée sans module, ou le module mal indenté | `ansible-playbook premier.yml --syntax-check` donne la ligne |
| `UNREACHABLE` | le devcontainer n'est pas sur le réseau front de l'environnement | `usine attach` |
| Les réglages d'`ansible.cfg` ignorés (utilisateur `vscode`, clé absente) | `ANSIBLE_CONFIG` non exporté dans ce terminal | `export ANSIBLE_CONFIG=$PWD/ansible.cfg`, depuis `project/ansible/` |
| `--limit test` : « no hosts matched » (bonus) | le play vise `dev` : `--limit` restreint, il n'ajoute pas | `hosts: web` |

## Ce que ça ne sait pas encore faire

Les serveurs ont un compte et une bannière, mais toujours pas d'application : c'est le lab `deploiement`.
