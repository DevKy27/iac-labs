#!/usr/bin/env bash
# Mise en service du serveur web de production — Réservations Valmorin.
# Livré par le prestataire avec la recette du serveur. À lancer une fois, depuis le poste d'exploitation.
#   bash infra/legacy/provision.sh
set -euo pipefail

IMAGE="ghcr.io/othila-academy/iac-labs-server:1.0.0"
NETWORK="prod-front"
SERVER="prod-web-1"

# Accès à la base (identifiants de lab, sans valeur hors du cours).
DB_HOST="prod-db"
DB_USER="reservations"
DB_PASSWORD="Valmorin2024!"

echo "Création du réseau $NETWORK…"
docker network create "$NETWORK"

echo "Démarrage du serveur $SERVER…"
docker run -d \
  --name "$SERVER" \
  --hostname "$SERVER" \
  --network "$NETWORK" \
  --restart unless-stopped \
  -e DB_HOST="$DB_HOST" \
  -e DB_USER="$DB_USER" \
  -e DB_PASSWORD="$DB_PASSWORD" \
  "$IMAGE"

echo "Serveur $SERVER en service sur le réseau $NETWORK (page d'accueil : port 8080, accès SSH : utilisateur deploy)."
