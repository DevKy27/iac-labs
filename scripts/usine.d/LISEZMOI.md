# Commandes de `usine`

`scripts/usine` est un répartiteur : `usine <commande> [arguments]` exécute `scripts/usine.d/<commande>.sh`.
Ajouter une commande, c'est ajouter un fichier. Personne n'édite le fichier d'un autre flux.

| Commande | Effet |
|---|---|
| `usine doctor` | Vérifie le poste ; finit par une ligne à envoyer au formateur |
| `usine pull` | Télécharge les images de `infra/images.txt` (à lancer chez soi) |
| `usine attach` | Rattache le devcontainer au réseau `usine` et à chaque réseau `<env>-front` existant (jamais `<env>-back`), installe la clé de lab dans `~/.ssh/usine_lab`. Silencieuse, idempotente ; lancée au démarrage et par les checks |
| `usine detach [env]` | Détache le devcontainer de `<env>-front` et `<env>-back` (par défaut : `prod`), pour qu'un réseau se supprime à la main |
| `usine up state` | Démarre `tfstate-db` (`infra/compose.state.yaml`) et attend qu'elle soit saine |
| `usine down [env…]` | Détache le devcontainer, `terraform destroy`, puis supprime ce qui reste sous les noms du lab. Sans argument : tous les environnements, jamais `tfstate-db` ni son volume. `usine down state` arrête `tfstate-db` et garde son volume |
| `usine rebuild [env…]` | Pour chaque `project/infra/envs/<env>/` qui contient du `.tf` : `init`, suppression de ce que le state ne connaît pas, `apply`, rattachement à `<env>-front`. Puis l'inventaire et le playbook de `project/ansible/` s'ils existent. Réinjecte une épreuve en cours |
| `usine verify` | `fmt -check`, `validate`, TFLint, `terraform test`, `ansible-lint`, `trivy config` ; s'arrête au premier échec |
| `usine status` | `tfstate-db`, chaque environnement, l'épreuve en cours, la mémoire |
| `usine incident derive` | Dérive de la production (lab etat) : un serveur web arrêté, `prod-db` supprimée. `usine incident clear` clôt une épreuve |

Contrat d'une commande :

- nom de fichier en minuscules, chiffres et tirets (`deploy.sh`, `incident.sh`) ; un fichier qui commence par `_`
  est une bibliothèque, pas une commande ;
- en tête : `#!/usr/bin/env bash`, une ligne `# usine: <description en français>` (reprise par `usine help`),
  puis `set -euo pipefail` et `source "$USINE_D/_lib.sh"` ;
- variables fournies : `USINE_ROOT` (racine du dépôt), `USINE_D` (ce dossier), `USINE_NETWORK` (réseau Docker commun) ;
- les arguments de la ligne de commande arrivent tels quels dans `"$@"` ;
- **idempotente**, messages en français, code de sortie non nul en cas d'échec ;
- **aucune montée de fichiers** : le démon Docker est celui de l'hôte, il ne voit ni les worktrees du rejeu ni les
  chemins Windows. Les fichiers passent par `docker cp`, le contexte de `docker build`, le bloc `upload` du provider Docker ou SSH ;
- rien n'est publié sur `0.0.0.0` : les ports vers l'hôte sont liés à `127.0.0.1` et configurables par variable.

`_infra.sh` (à sourcer après `_lib.sh`) fournit le nommage des environnements et `declared_envs`, `known_envs`,
`env_tf`, `env_has_tf`, `env_uses_pg`, `remove_orphans`, `detach_env`, `attach_env`, `state_up` ; il exporte
`PG_CONN_STR` s'il manque.

`_lib.sh` fournit : `title`, `info`, `ok`, `warn`, `fail`, `hint`, `die`, `require_docker`, `list_images`,
`image_present`, `ensure_network` (crée le réseau et y rattache le devcontainer), `attach_self`, `ensure_lab_key`,
`container_state`, `lab_ssh`, `wait_ssh`.
