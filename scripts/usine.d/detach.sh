#!/usr/bin/env bash
# usine: Détache le devcontainer des réseaux d'un environnement : usine detach [env] (sans argument : prod)
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"
# shellcheck source=_infra.sh
source "$USINE_D/_infra.sh"

# Un réseau où le devcontainer est rattaché (usine attach) ne se supprime pas : docker network rm le refuse.
# usine attach le rattache de nouveau.
require_docker
env="${1:-prod}"
require_env "$env"
detach_env "$env"
ok "devcontainer détaché de $env-front et $env-back (usine attach pour le rattacher)"
