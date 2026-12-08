#!/usr/bin/env bash
# Fonctions communes aux commandes qui pilotent l'infrastructure des étudiants (up, down, rebuild, status,
# incident). À sourcer après _lib.sh : source "$USINE_D/_infra.sh"
#
# Nommage (fait contrat avec les labs) :
#   environnement <env> : project/infra/envs/<env>/ ; réseaux <env>-front, <env>-back ; conteneurs <env>-web-<n>,
#   <env>-db, <env>-lb ; volume <env>-db-data. State partagé : tfstate-db (réseau usine, volume tfstate-data).

PROJECT="$USINE_ROOT/project"
ENVS_DIR="$PROJECT/infra/envs"
# shellcheck disable=SC2034 # lu par up.sh et down.sh
STATE_COMPOSE="$USINE_ROOT/infra/compose.state.yaml"
DEFAULT_ENVS=(dev test prod)

# Chaîne de connexion du backend « pg » : posée par le devcontainer, sinon ici (identifiants de lab).
export PG_CONN_STR="${PG_CONN_STR:-postgres://tfstate:lab-tfstate-password@tfstate-db:5432/tfstate?sslmode=disable}"
export TF_IN_AUTOMATION=1

valid_env() { [[ "$1" =~ ^[a-z][a-z0-9]*$ ]]; }
require_env() { valid_env "$1" || die "nom d'environnement invalide « $1 » (dev, test, prod…)."; }

# L'environnement a-t-il du code Terraform ?
env_has_tf() { compgen -G "$ENVS_DIR/$1/*.tf" >/dev/null; }

# Environnements décrits dans project/infra/envs/ (un par dossier qui contient du .tf), dans l'ordre alphabétique.
declared_envs() {
  local dir
  for dir in "$ENVS_DIR"/*/; do
    [[ -d "$dir" ]] || continue
    dir="${dir%/}"
    dir="${dir##*/}"
    valid_env "$dir" && env_has_tf "$dir" && echo "$dir"
  done
  return 0
}

# Tous les environnements connus : dev, test, prod, ceux de project/ et ceux qui ont laissé un réseau sur le démon.
known_envs() {
  {
    printf '%s\n' "${DEFAULT_ENVS[@]}"
    declared_envs
    docker network ls --format '{{.Name}}' 2>/dev/null | sed -nE 's/^([a-z][a-z0-9]*)-(front|back)$/\1/p'
  } | sort -u
}

# Le code de l'environnement utilise-t-il le backend pg (tfstate-db) ?
env_uses_pg() { grep -qsE '^[[:space:]]*backend[[:space:]]+"pg"' "$ENVS_DIR/$1"/*.tf; }

env_tf() {
  local env="$1"
  shift
  terraform -chdir="$ENVS_DIR/$env" "$@"
}

# Fichier de variables à passer à terraform : terraform.tfvars et *.auto.tfvars sont lus d'office ; sinon <env>.tfvars.
env_var_args() {
  local dir="$ENVS_DIR/$1"
  if [[ ! -f "$dir/terraform.tfvars" ]] && ! compgen -G "$dir/*.auto.tfvars" >/dev/null && [[ -f "$dir/$1.tfvars" ]]; then
    echo "-var-file=$1.tfvars"
  fi
}

# Lance une commande et rend sa sortie ; en cas d'échec, affiche la fin de sa sortie sur la sortie d'erreur.
tf_step() {
  local label="$1" lines="$2" out
  shift 2
  if ! out="$("$@" 2>&1)"; then
    {
      fail "$label échoue. Fin de sa sortie :"
      tail -n "$lines" <<<"$out" | sed 's/^/      /'
    } >&2
    return 1
  fi
  printf '%s' "$out"
}

# Conteneurs, réseaux et volume que le lab crée pour un environnement (noms fixés, voir l'en-tête).
env_containers() {
  docker ps -a --format '{{.Names}}' | grep -E "^$1-(web-[0-9]+|db|lb)\$" | sort -V || true
}
env_networks() {
  docker network ls --format '{{.Name}}' | grep -E "^$1-(front|back)\$" || true
}
env_volumes() {
  docker volume ls -q | grep -E "^$1-db-data\$" || true
}

# Noms des conteneurs, réseaux et volumes Docker que le state de l'environnement connaît (rien s'il n'y a pas de state).
# Un objet du même nom mais d'un autre identifiant n'est pas celui du state (un state périmé, celui d'un autre
# clone) : son nom n'est pas rendu, l'objet sera traité comme un reste.
state_names() {
  local type name id live
  env_tf "$1" show -json -no-color 2>/dev/null \
    | jq -r '[.. | objects | select(has("type") and has("values"))
              | select(.type | test("^docker_(container|network|volume)$"))
              | "\(.type) \(.values.name) \(.values.id)"] | .[]' 2>/dev/null \
    | while read -r type name id; do
      case "$type" in
        docker_container) live="$(docker container inspect -f '{{.Id}}' "$name" 2>/dev/null || true)" ;;
        docker_network) live="$(docker network inspect -f '{{.Id}}' "$name" 2>/dev/null || true)" ;;
        *) live="$id" ;;
      esac
      [[ -z "$live" || "$live" == "$id" ]] && echo "$name"
    done
  return 0
}

# Détache le devcontainer des réseaux de l'environnement : un réseau où il est rattaché ne se supprime pas.
detach_env() {
  local self net
  self="$(self_container)"
  [[ -n "$self" ]] || return 0
  for net in "$1-front" "$1-back"; do
    docker network disconnect -f "$net" "$self" >/dev/null 2>&1 || true
  done
}

# Supprime les objets du lab de l'environnement que le state ne connaît pas (tous, s'il n'y a pas de state) :
# restes du script du prestataire, d'un autre clone, d'un state perdu après « lab catchup ».
# Affiche ce qui a été supprimé, rien sinon.
remove_orphans() {
  local env="$1" keep name names self removed=()
  keep=" $(state_names "$env" | tr '\n' ' ') "
  self="$(self_container)"
  for name in $(env_containers "$env"); do
    [[ "$keep" == *" $name "* ]] && continue
    docker rm -f "$name" >/dev/null 2>&1 && removed+=("$name")
  done
  for name in $(env_networks "$env"); do
    [[ "$keep" == *" $name "* ]] && continue
    [[ -z "$self" ]] || docker network disconnect -f "$name" "$self" >/dev/null 2>&1 || true
    # Un conteneur resté sur le réseau (conteneur jetable d'un check) empêcherait sa suppression.
    names="$(docker network inspect "$name" --format '{{range .Containers}}{{.Name}} {{end}}' 2>/dev/null || true)"
    # shellcheck disable=SC2086 # une liste de noms
    [[ -z "${names// /}" ]] || docker rm -f $names >/dev/null 2>&1 || true
    docker network rm "$name" >/dev/null 2>&1 && removed+=("$name")
  done
  for name in $(env_volumes "$env"); do
    [[ "$keep" == *" $name "* ]] && continue
    docker volume rm -f "$name" >/dev/null 2>&1 && removed+=("$name")
  done
  [[ "${#removed[@]}" -eq 0 ]] || echo "${removed[*]}"
}

# Rattache le devcontainer au réseau front de l'environnement (jamais à back : la base reste injoignable),
# puis attend que chaque serveur web accepte la clé de lab en SSH.
attach_env() {
  local env="$1" name
  attach_self "$env-front"
  ensure_lab_key
  [[ -n "$(self_container)" ]] || return 0
  for name in $(docker ps --format '{{.Names}}' | grep -E "^$env-web-[0-9]+\$" | sort -V); do
    wait_ssh "$name" 30 || warn "$name n'accepte pas encore la clé de lab en SSH"
  done
}

# tfstate-db répond-elle ?
state_up() { [[ "$(container_state tfstate-db)" == running ]] && pg_isready -q -d "$PG_CONN_STR" -t 2 >/dev/null 2>&1; }
