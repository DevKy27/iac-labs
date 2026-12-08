# Corrigé — `roles`

## La solution en un écran

Le squelette copié (`cp -r .othila-lab/labs/roles/squelette/. project/ansible/`), puis :

- `roles/reservations/tasks/main.yml` : les tâches de `deploy.yml`, désindentées ; le fichier d'environnement passe
  par `ansible.builtin.template` (`src: reservations.env.j2`) ; `notify: Redémarrer reservations` sur le code et
  sur le gabarit ; `ansible.builtin.meta: flush_handlers` juste avant « Service démarré » ;
- `roles/reservations/templates/reservations.env.j2` :

```jinja
APP_VERSION={{ app_version }}
APP_COMMIT={{ app_commit }}
DB_HOST={{ db_host }}
DB_NAME={{ db_name }}
DB_USER={{ db_user }}
DB_PASSWORD={{ db_password }}
LOG_LEVEL={{ log_level }}
```

- `roles/reservations/handlers/main.yml` :

```yaml
- name: Redémarrer reservations
  ansible.builtin.service:
    name: reservations
    state: restarted
```

- `group_vars/test.yml` et `group_vars/prod.yml`, sur le modèle de `dev.yml` (`db_host: prod-db`,
  `db_password: lab-prod-password`) ;
- `site.yml` : `hosts: web` ; `deploy.yml` supprimé.

Premier passage après l'étape `role` : `changed=0` sur dev (le rangement n'a rien changé). Passage sur `web` : prod,
mal configurée à la première étape, voit son gabarit changer, le handler redémarre ses deux serveurs, `/ready`
repasse au vert. Second passage : `changed=0` partout.

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| `role-zero-changement-dev` : `changed` sur le fichier d'environnement | le gabarit ne rend pas exactement le même texte (une ligne en plus, `LOG_LEVEL` oublié) | `--check --diff` montre la ligne |
| `'db_host' is undefined` | `group_vars/<env>.yml` absent, ou mal nommé (`group_vars/production.yml`) | le nom du fichier est celui du groupe de l'inventaire |
| Prod reste rouge après le passage sur `web` | pas de `notify`, ou pas de `flush_handlers` : la vérification `/ready` échoue avant le redémarrage, et un hôte en échec ne joue pas ses handlers | `flush_handlers` avant « Service démarré » |
| `ERROR! The requested handler … was not found` | le nom dans `notify:` diffère de celui du handler | au caractère près |
| `ansible-lint` : `var-naming[no-role-prefix]` | règle écartée par `.ansible-lint` (fourni) | vérifier que `.ansible-lint` a été copié (`cp -r …/squelette/.`) |

## Reprendre au lab securite

Après `npx lab catchup securite`, le vault de la solution est chiffré avec le mot de passe de LAB
`mot-de-passe-du-vault-de-lab`, et la base de prod a tourné vers `lab-prod-rotation-2026`. Avant `usine rebuild` :

```bash
printf '%s\n' 'mot-de-passe-du-vault-de-lab' > project/ansible/.vault-pass && chmod 600 project/ansible/.vault-pass
for e in dev test; do printf 'db_password = "lab-%s-password"\n' $e > project/infra/envs/$e/secrets.auto.tfvars; done
printf 'db_password = "lab-prod-rotation-2026"\n' > project/infra/envs/prod/secrets.auto.tfvars
docker exec prod-db psql -U reservations -d reservations -c "ALTER ROLE reservations PASSWORD 'lab-prod-rotation-2026'"
usine rebuild
```

## Ce que ça ne sait pas encore faire

Les mots de passe des trois bases sont en clair dans `group_vars/` et dans `terraform.tfvars`, dans un dépôt public.
C'est le lab `securite`.
