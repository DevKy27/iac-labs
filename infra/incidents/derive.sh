#!/usr/bin/env bash
# Incident du lab etat : une dérive. Quelqu'un a « dépanné » la production à la main, hors du code :
# un serveur web est arrêté, et le conteneur prod-db a été supprimé (son volume prod-db-data reste).
# « terraform plan » le voit (~ serveur à modifier sur place, + prod-db à créer : code de sortie 2 avec
# -detailed-exitcode), « terraform apply » remet la réalité d'accord avec le code (plan suivant : 0).
# Le provider Docker (kreuzwerker/docker 4.7.0) ne voit PAS un réseau ajouté ou retiré à la main : une dérive de
# réseau serait invisible au plan. D'où ce choix.
#   usine incident derive          provoque la dérive (idempotent)
#   usine incident derive clear    rien à faire : le remède, c'est terraform plan puis terraform apply
# Réglages (essais) : USINE_DERIVE_ENV (prod), USINE_DERIVE_WEB (le dernier serveur web, prod-web-2 en général),
# USINE_DERIVE_DB (<env>-db).
set -euo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

ENV="${USINE_DERIVE_ENV:-prod}"
DB="${USINE_DERIVE_DB:-$ENV-db}"

if [[ "${1:-inject}" == clear ]]; then
  info "Rien à retirer à la main : c'est « terraform plan » puis « terraform apply » qui remettent l'infrastructure d'accord avec le code."
  exit 0
fi

require_docker
WEB="${USINE_DERIVE_WEB:-$(docker ps -a --format '{{.Names}}' | grep -E "^$ENV-web-[0-9]+\$" | sort -V | tail -n 1 || true)}"
if [[ -z "$WEB" ]] || ! docker container inspect "$WEB" >/dev/null 2>&1; then
  die "aucun serveur $ENV-web-* : l'infrastructure de $ENV n'est pas déployée (usine rebuild $ENV)."
fi

if [[ "$(docker inspect "$WEB" --format '{{.State.Running}}')" == true ]]; then
  docker stop "$WEB" >/dev/null || die "impossible d'arrêter $WEB."
fi
if docker container inspect "$DB" >/dev/null 2>&1; then
  docker rm -f "$DB" >/dev/null || die "impossible de supprimer $DB."
fi

echo
echo "$(date '+%H:%M') — Message de Kévin, de l'astreinte, posté vendredi soir dans le canal de l'équipe :"
echo "  « $WEB consommait de la mémoire pour rien, je l'ai arrêté. J'ai aussi supprimé le conteneur $DB,"
echo "    je pensais que c'était un reste de test. Je vous laisse vérifier lundi. Bon week-end ! »"
