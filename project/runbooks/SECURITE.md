# Plan de sécurisation — Réservations Valmorin

## Secrets

- Le mot de passe de chaque base vit à deux endroits, jamais en clair dans le dépôt :
  - côté Ansible, dans `project/ansible/group_vars/web/vault.yml`, chiffré par Ansible Vault. Le mot de passe du
    vault est dans `project/ansible/.vault-pass`, ignoré par Git, et dans le gestionnaire de mots de passe de
    l'équipe ;
  - côté Terraform, dans `project/infra/envs/<env>/secrets.auto.tfvars`, ignoré par Git.
- Il reste en clair dans le state (tfstate-db) et dans le fichier d'environnement de chaque serveur (mode 0600,
  root). tfstate-db est donc un actif sensible : accès réservé, sauvegardes chiffrées, jamais publié.
- Fuites connues : `lab-prod-password` et le mot de passe du prestataire (`infra/legacy/provision.sh`) sont dans
  l'historique Git d'un dépôt public. Ils sont considérés comme compromis : le premier a tourné, le second ne sert
  plus nulle part.
- Rotation : à chaque départ d'une personne qui y avait accès, après toute fuite, et sinon tous les six mois. Dans
  l'ordre : la base (`ALTER ROLE`), Ansible (vault, `site.yml`), Terraform (`secrets.auto.tfvars`, `apply`). On
  vérifie que l'ancien est refusé.

## Conformité

- `usine verify` à chaque commit (le pipeline le lancera au module CI/CD) : `terraform fmt`, `validate`, TFLint,
  `terraform test`, `ansible-lint`, `trivy config` sur `project/infra`.
- Seuil : aucun défaut élevé ou critique. Une exception s'écrit dans un `.trivyignore`, avec sa raison et sa date
  de fin, et se relit en revue de code.
- Le détecteur de secrets (`trivy fs --scanners secret`, règle du cours) tourne sur l'arbre de travail avant chaque
  push ; il ne voit pas l'historique : `git log -S` pour une recherche ponctuelle.

## Mises à jour

- Les images (serveur, base, répartiteur) et les outils du devcontainer sont épinglés par condensat (sha256) : une
  mise à jour est un commit, relu et rejoué.
- Les correctifs de sécurité des serveurs passent par Ansible, serveur par serveur (`serial: 1`) derrière le
  répartiteur, d'abord en dev, puis test, puis prod.
- Les providers Terraform sont épinglés (`version = "4.7.0"`) ; leur mise à jour suit le même chemin.

## Détection

- Dérive : `terraform plan -detailed-exitcode` chaque matin sur les trois environnements (code 2 : quelqu'un a
  touché à la main) ; un second passage de `site.yml` doit annoncer `changed=0`.
- Fuite de secret : le détecteur de secrets sur chaque commit ; une connexion refusée en série sur une base
  (journaux PostgreSQL) déclenche une rotation.
- Le service : `/ready` derrière chaque répartiteur, surveillé ; sa raison dit si c'est la base.
