#!/usr/bin/env bash
# usine: Télécharge toutes les images des trois jours (à lancer chez soi, avant le cours)
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"

require_docker

mapfile -t images < <(list_images)
total="${#images[@]}"
if [[ "$total" -eq 0 ]]; then
  echo "Aucune image listée dans infra/images.txt : rien à télécharger."
  exit 0
fi

present=0
for image in "${images[@]}"; do
  if image_present "$image"; then present=$((present + 1)); fi
done
echo "Images du cours : $present sur $total déjà sur ce poste."
if [[ "$present" -lt "$total" ]]; then echo "Téléchargement des $((total - present)) autres. Si tu l'interromps, relance : on reprend où l'on s'était arrêté."; fi

# Une image citée par étiquette et condensat (nom:tag@sha256:…) arrive sans son étiquette : docker pull par
# condensat ne la pose pas. On la pose, pour les scripts qui citent nom:tag (infra/legacy/provision.sh).
tag_short() {
  local image="$1" short="${1%%@*}"
  [[ "$image" == *@* && "${short##*/}" == *:* ]] || return 0
  docker tag "$image" "$short" >/dev/null 2>&1 || true
}

missing=()
n=0
err="${TMPDIR:-/tmp}/usine-pull.err"
for image in "${images[@]}"; do
  n=$((n + 1))
  short="${image%%@*}"
  if image_present "$image"; then
    tag_short "$image"
    ok "[$n/$total] $short (déjà là)"
    continue
  fi
  title "[$n/$total] $short"
  start=$SECONDS
  pulled=0
  for attempt in 1 2 3; do
    # Dans un terminal, Docker affiche sa propre progression, couche par couche ; ailleurs (journal, CI), rien.
    if [[ -t 1 ]]; then
      docker pull "$image" 2>"$err" && pulled=1
    else
      docker pull --quiet "$image" >/dev/null 2>"$err" && pulled=1
    fi
    [[ "$pulled" -eq 1 ]] && break
    warn "essai $attempt sur 3 échoué, nouvel essai dans $((attempt * 2)) s"
    sleep $((attempt * 2))
  done
  if [[ "$pulled" -eq 1 ]]; then
    tag_short "$image"
    ok "[$n/$total] $short ($((SECONDS - start)) s)"
  else
    fail "[$n/$total] $short"
    hint "$(tail -n 1 "$err")"
    missing+=("$short")
  fi
done

echo
if [[ "${#missing[@]}" -gt 0 ]]; then
  echo "${#missing[@]} image(s) sur $total n'ont pas pu être téléchargées :"
  printf '  - %s\n' "${missing[@]}"
  echo
  echo "Vérifie ta connexion et relance « usine pull » : seules les images manquantes sont reprises."
  echo "Si le message parle de « toomanyrequests », le Docker Hub limite les téléchargements anonymes :"
  echo "attends une heure, ou connecte-toi avec « docker login »."
  exit 1
fi
echo "Les $total images sont là. Vérifie ton poste avec « usine doctor »."
