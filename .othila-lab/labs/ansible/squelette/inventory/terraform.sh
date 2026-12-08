#!/usr/bin/env bash
# Fourni (lab ansible) : inventaire dynamique. Pour chaque environnement de project/infra/envs/, la sortie Terraform
# « servers » (nom → adresse sur le réseau front) devient un groupe du même nom. Aucune adresse n'est écrite à la
# main : un serveur ajouté par Terraform apparaît ici au passage suivant.
#   ./terraform.sh --list     ce qu'Ansible lit (essaie : ./terraform.sh --list | jq)
set -euo pipefail
ENVS="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../infra/envs" && pwd)"

# --host <nom> : rien de plus à dire, tout est déjà dans _meta.
if [[ "${1:-}" == "--host" ]]; then
  echo '{}'
  exit 0
fi

inventory='{"_meta": {"hostvars": {}}}'
for dir in "$ENVS"/*/; do
  env="$(basename "$dir")"
  compgen -G "$dir*.tf" >/dev/null || continue
  # Un environnement jamais appliqué n'a pas de sortie : on le signale, sans bloquer les autres.
  if ! servers="$(terraform -chdir="$dir" output -json servers 2>/dev/null)"; then
    echo "terraform.sh : pas de sortie servers pour $env (terraform apply fait ?)" >&2
    continue
  fi
  inventory="$(jq --arg env "$env" --argjson servers "$servers" '
    .[$env] = {hosts: ($servers | keys)}
    | ._meta.hostvars += ($servers | with_entries(.value = {ansible_host: .value}))
  ' <<<"$inventory")"
done
echo "$inventory"
