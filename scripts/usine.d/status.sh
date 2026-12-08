#!/usr/bin/env bash
# usine: Ce qui tourne : tfstate-db, chaque environnement, l'incident en cours, la mémoire consommée
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"
# shellcheck source=_infra.sh
source "$USINE_D/_infra.sh"

require_docker
self="$(self_container)"
attached=""
[[ -z "$self" ]] || attached=" $(docker inspect "$self" --format '{{range $n, $_ := .NetworkSettings.Networks}}{{$n}} {{end}}') "

title "State Terraform (tfstate-db)"
case "$(container_state tfstate-db)" in
  running)
    if state_up; then ok "tfstate-db répond (schémas : $(psql "$PG_CONN_STR" -Atc "select string_agg(schema_name, ', ' order by schema_name) from information_schema.schemata where schema_name !~ '^(pg_|information_schema|public)'" 2>/dev/null || echo '?'))"
    else warn "tfstate-db tourne mais ne répond pas depuis ici"; hint "usine attach"; fi
    ;;
  absent) info "tfstate-db absente (usine up state, à partir du lab etat)" ;;
  *) warn "tfstate-db : $(container_state tfstate-db)"; hint "usine up state" ;;
esac

title "Environnements"
found=0
for env in $(known_envs); do
  containers="$(env_containers "$env")"
  networks="$(env_networks "$env")"
  [[ -n "$containers$networks" ]] || env_has_tf "$env" || continue
  found=1
  printf '  %s%s%s' "$_c_bold" "$env" "$_c_off"
  env_has_tf "$env" && printf '  (project/infra/envs/%s/)' "$env"
  echo
  if [[ -z "$containers$networks" ]]; then
    info "  rien ne tourne (usine rebuild $env)"
    continue
  fi
  for name in $containers; do
    line="$name : $(container_state "$name")"
    if [[ "$name" == *-lb ]]; then
      port="$(docker port "$name" 80/tcp 2>/dev/null | head -n 1)"
      [[ -z "$port" ]] || line+=", navigateur : http://$port/"
    elif [[ "$name" == *-web-* && -n "$self" && "$attached" == *" $env-front "* && "$(container_state "$name")" == running ]]; then
      health="$(curl -fsS -m 2 "http://$name:8080/health" >/dev/null 2>&1 && echo 'répond' || echo 'ne répond pas')"
      line+=", page :8080 $health"
    fi
    info "  $line"
  done
  for net in $networks; do
    if [[ -n "$self" && "$net" == *-front ]]; then
      if [[ "$attached" == *" $net "* ]]; then info "  réseau $net (devcontainer rattaché)"; else info "  réseau $net (devcontainer non rattaché : usine attach)"; fi
    else
      info "  réseau $net"
    fi
  done
done
((found)) || info "aucun environnement (usine rebuild, une fois project/infra/envs/<env>/ écrit)"

if [[ -f "$USINE_ROOT/.usine/incident" ]]; then
  title "Épreuve"
  bash "$USINE_D/incident.sh" status
fi

title "Mémoire (docker stats)"
mapfile -t running < <(docker ps --format '{{.Names}}' | grep -E '^(tfstate-db|[a-z][a-z0-9]*-(web-[0-9]+|db|lb))$' | sort -V || true)
if [[ "${#running[@]}" -eq 0 ]]; then
  info "aucun conteneur du cours en marche"
else
  docker stats --no-stream --format '{{.Name}}\t{{.MemUsage}}' "${running[@]}" 2>/dev/null | sed 's/^/  /' \
    || info "mesure impossible pour l'instant (un conteneur vient de s'arrêter) : relance usine status"
fi
