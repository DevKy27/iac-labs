#!/usr/bin/env bash
# usine: Démarre tfstate-db (backend du state Terraform) et attend qu'elle soit saine : usine up state
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"
# shellcheck source=_infra.sh
source "$USINE_D/_infra.sh"

# Les environnements (dev, test, prod) ne se démarrent pas ici : c'est le Terraform de l'étudiant (usine rebuild).
[[ $# -gt 0 ]] || die "précise ce qu'il faut démarrer : usine up state."

up_state() {
  require_docker
  title "tfstate-db (backend pg du state Terraform)"
  ensure_network "$USINE_NETWORK"
  local out
  if ! out="$(docker compose -f "$STATE_COMPOSE" up -d --wait --wait-timeout 90 2>&1)"; then
    fail "tfstate-db ne démarre pas. Fin de la sortie de docker compose :"
    tail -n 8 <<<"$out" | sed 's/^/      /'
    hint "docker logs tfstate-db"
    return 1
  fi
  # Depuis le devcontainer : la base se joint par son nom sur le réseau usine, sans port publié.
  if [[ -n "$(self_container)" ]]; then
    local deadline=$((SECONDS + 30))
    until pg_isready -q -d "$PG_CONN_STR" -t 2 >/dev/null 2>&1; do
      ((SECONDS < deadline)) || {
        fail "tfstate-db tourne, mais ne répond pas depuis le devcontainer."
        hint "usine attach, puis : pg_isready -d \"\$PG_CONN_STR\""
        return 1
      }
      sleep 1
    done
  fi
  ok "tfstate-db est saine (réseau $USINE_NETWORK, volume tfstate-data, aucun port publié)"
  info "Connexion : PG_CONN_STR=$PG_CONN_STR"
}

for target in "$@"; do
  case "$target" in
    state) up_state ;;
    *) die "cible inconnue « $target » : seule « usine up state » existe (les environnements : usine rebuild)." ;;
  esac
done
