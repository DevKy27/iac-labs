# Corrigé — `securite`

## Où était le mot de passe

`terraform.tfvars` (les trois environnements), le state (`terraform state pull` : `POSTGRES_PASSWORD=…`, en clair,
malgré `sensitive`), `group_vars/<env>.yml`, le fichier d'environnement de chaque serveur, et l'historique Git
(`git log -S lab-prod-password`). Le détecteur de secrets en trouve un de plus : celui du prestataire, dans
`infra/legacy/provision.sh`. Ce qui est dans l'historique d'un dépôt public est compromis : on le fait tourner.

## La solution en un écran

Ansible (depuis `project/ansible/`) :

```bash
printf '%s\n' 'mot-de-passe-du-vault-de-lab' > .vault-pass && chmod 600 .vault-pass   # secret de LAB, hors de Git
# ansible.cfg, [defaults] : vault_password_file = .vault-pass
ansible-vault encrypt group_vars/web/vault.yml      # vault_db_passwords: {dev: …, test: …, prod: …}
# group_vars/<env>.yml : db_password: "{{ vault_db_passwords.<env> }}"
```

Terraform : `db_password` quitte `terraform.tfvars` pour `secrets.auto.tfvars` (une ligne `secrets.auto.tfvars`
dans `.gitignore`) ; `plan` : No changes.

Rotation de prod (le corrigé utilise `lab-prod-rotation-2026`, un secret de LAB) :

```bash
docker exec prod-db psql -U reservations -d reservations -c "ALTER ROLE reservations PASSWORD 'lab-prod-rotation-2026'"
EDITOR="code --wait" ansible-vault edit group_vars/web/vault.yml     # prod: lab-prod-rotation-2026
ansible-playbook site.yml                                            # le handler redémarre prod
# envs/prod/secrets.auto.tfvars : db_password = "lab-prod-rotation-2026"
terraform -chdir=project/infra/envs/prod apply                       # prod-db recréée, son volume gardé
```

Conformité : `project/cloud-exemple/main.tf` corrigé (TLS 1.2, HTTPS seul, aucun conteneur public, `network_rules`
en `Deny`, SSH limité à `10.0.0.0/24`, base sans accès public, mot de passe en variable `sensitive`) ;
`trivy config --severity HIGH,CRITICAL --exit-code 1 project/cloud-exemple` rend 0.

`project/runbooks/SECURITE.md` : quatre sections (Secrets, Conformité, Mises à jour, Détection), avec des faits
du projet.

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| `Attempting to decrypt but no vault secrets found` | `vault_password_file` absent d'`ansible.cfg`, ou `ANSIBLE_CONFIG` non exporté | `export ANSIBLE_CONFIG=$PWD/ansible.cfg` |
| `secrets.auto.tfvars` dans `git status` | la ligne n'est pas dans `.gitignore` | `git check-ignore -v <fichier>` |
| Après `terraform apply`, l'ancien mot de passe marche encore | `POSTGRES_PASSWORD` ne sert qu'à la création de la base | `ALTER ROLE` |
| Prod rouge après `ALTER ROLE` | normal : l'application a l'ancien | vault, puis `site.yml` |
| Trivy toujours rouge après une correction | `allow_nested_items_to_be_public` corrigé mais pas `network_rules` (AZU-0012) | chaque identifiant a sa page de résolution |

## Bonus

`project/cloud-exemple/.trivyignore` : une ligne de commentaire (raison, date de fin), puis l'identifiant, pour
chaque défaut moyen ou faible accepté.

## Ce que ça ne sait pas encore faire

Rien ne lance ces contrôles automatiquement : `usine verify`, le détecteur de secrets et `plan` attendent qu'on y
pense. C'est le module CI/CD : un pipeline les lancera à chaque commit, à partir de cette solution.
