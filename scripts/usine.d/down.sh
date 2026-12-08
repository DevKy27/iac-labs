#!/usr/bin/env bash
# usine: Détruit un ou plusieurs environnements : usine down [env…] (sans argument : tous, sauf tfstate-db)
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"
# shellcheck source=_infra.sh
source "$USINE_D/_infra.sh"

# Pour chaque environnement : le devcontainer est détaché de ses réseaux (sinon terraform destroy échoue sur le
# réseau), terraform destroy s'il y a du code, puis ce qui reste encore sous les noms du lab est supprimé.
# tfstate-db et son volume ne partent jamais avec « usine down » : « usine down state » arrête le conteneur et
# garde le volume (les states des environnements y restent).

down_state() {
  docker compose -f "$STATE_COMPOSE" down >/dev/null 2>&1 || docker rm -f tfstate-db >/dev/null 2>&1 || true
  ok "tfstate-db arrêtée ; le volume tfstate-data est conservé (docker volume rm tfstate-data pour l'effacer)"
}

down_env() {
  local env="$1" removed destroyed=0
  detach_env "$env"
  if env_has_tf "$env"; then
    if env_uses_pg "$env" && ! state_up; then
      warn "$env : tfstate-db ne répond pas, terraform destroy impossible : suppression par les noms"
    elif tf_step "terraform init ($env)" 8 env_tf "$env" init -input=false -no-color >/dev/null; then
      # shellcheck disable=SC2046 # zéro ou un argument
      if tf_step "terraform destroy ($env)" 12 env_tf "$env" destroy -input=false -auto-approve -no-color \
        $(env_var_args "$env") >/dev/null; then
        destroyed=1
      else
        warn "$env : suppression par les noms"
      fi
    fi
  fi
  # Ce que le state ne connaît pas, ou plus : restes du prestataire, d'un autre clone, d'un destroy qui a échoué.
  for _ in 1 2; do
    removed="$(remove_orphans "$env")"
    [[ -n "$(env_containers "$env")$(env_networks "$env")" ]] || break
  done
  # Il reste des objets (destroy refusé par prevent_destroy, par exemple) : le state local les décrit encore, on
  # le garde.
  if [[ -n "$(env_containers "$env")$(env_networks "$env")" ]]; then
    fail "$env : il reste $(env_containers "$env" | tr '\n' ' ')$(env_networks "$env" | tr '\n' ' ')"
    return 1
  fi
  # Un destroy réussi laisse un state local vide, juste : on le garde (le prochain apply en fait sa sauvegarde).
  # Sinon, le state local ne dit plus la vérité : on l'efface.
  if ((destroyed == 0)) || [[ -n "$removed" ]]; then
    rm -f "$ENVS_DIR/$env/terraform.tfstate" "$ENVS_DIR/$env/terraform.tfstate.backup"
  fi
  ok "$env : environnement supprimé${removed:+ (supprimés par leur nom : $removed)}"
}

require_docker
if [[ $# -eq 0 ]]; then
  mapfile -t envs < <(known_envs)
  set -- "${envs[@]}"
fi
status=0
for env in "$@"; do
  if [[ "$env" == state ]]; then
    down_state
    continue
  fi
  require_env "$env"
  down_env "$env" || status=1
done
exit "$status"
