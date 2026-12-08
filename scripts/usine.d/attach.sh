#!/usr/bin/env bash
# usine: Rattache le devcontainer au réseau de l'usine et aux réseaux *-front existants (automatique au démarrage)
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"

# Appelée par postStartCommand et par les checks avant de joindre un serveur : silencieuse, idempotente, et ne doit
# jamais empêcher le devcontainer de démarrer. Jamais de réseau *-back : la base reste injoignable du devcontainer.
docker_ok || exit 0
attach_self || true
for network in $(docker network ls --format '{{.Name}}' | grep -E '^[a-z][a-z0-9]*-front$' || true); do
  attach_self "$network" >/dev/null 2>&1 || true
done
ensure_lab_key || true
