#!/usr/bin/env bash
# usine: Reconstruit depuis project/ : usine rebuild [env…] (après lab init et après chaque lab catchup)
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"
# shellcheck source=_infra.sh
source "$USINE_D/_infra.sh"

# Chaque étape s'annonce et ne s'exécute que si ses fichiers existent dans project/. Le code du projet fait foi :
#   1. pour chaque project/infra/envs/<env>/ qui contient du .tf : ce que le state ne connaît pas est supprimé
#      (avant le lab etat, le state est un fichier local et jetable ; après un catchup, il manque), puis
#      terraform init et apply, puis le devcontainer est rattaché à <env>-front ;
#   2. l'inventaire Ansible, puis le playbook, s'ils existent dans project/ansible/ ;
#   3. une épreuve en cours est réinjectée.
ANSIBLE_DIR="$PROJECT/ansible"
usine() { bash "$USINE_ROOT/scripts/usine" "$@"; }
skip() { info "— $* : rien à faire"; }

rebuild_env() {
  local env="$1" removed out
  title "Environnement $env (project/infra/envs/$env/)"
  if env_uses_pg "$env" && ! state_up; then
    info "le state de $env est dans tfstate-db : usine up state"
    usine up state >/dev/null || die "tfstate-db ne démarre pas : usine up state pour voir pourquoi."
  fi
  if env_uses_pg "$env" && [[ -s "$ENVS_DIR/$env/terraform.tfstate" ]]; then
    # Un state local d'avant le lab etat (resté après « lab catchup ») décrit ce qui tourne : il part dans
    # tfstate-db, puis quitte le poste (il contient le mot de passe de la base).
    info "state local trouvé : terraform init -migrate-state, vers tfstate-db…"
    tf_step "terraform init -migrate-state" 8 env_tf "$env" init -migrate-state -force-copy -input=false -no-color \
      >/dev/null || return 1
    rm -f "$ENVS_DIR/$env/terraform.tfstate" "$ENVS_DIR/$env/terraform.tfstate.backup"
    ok "state local versé dans tfstate-db, puis supprimé du poste"
  fi
  info "terraform init…"
  tf_step "terraform init" 8 env_tf "$env" init -input=false -no-color >/dev/null || return 1
  removed="$(remove_orphans "$env")"
  if [[ -n "$removed" ]]; then
    ok "absents du state, supprimés : $removed"
  else
    ok "rien d'étranger au state"
  fi
  info "terraform apply…"
  # shellcheck disable=SC2046 # zéro ou un argument
  out="$(tf_step "terraform apply" 15 env_tf "$env" apply -input=false -auto-approve -no-color $(env_var_args "$env"))" \
    || return 1
  ok "$(grep -E '^Apply complete' <<<"$out" || echo 'terraform apply terminé')"
  attach_env "$env"
  ok "devcontainer rattaché à $env-front"
}

# Fichier d'inventaire Ansible : celui que nomme ansible.cfg, sinon inventory/ ou inventory.*, sinon rien.
ansible_inventory() {
  local cfg="$ANSIBLE_DIR/ansible.cfg" inv
  if [[ -f "$cfg" ]]; then
    inv="$(sed -nE 's/^[[:space:]]*inventory[[:space:]]*=[[:space:]]*([^[:space:]#;]+).*/\1/p' "$cfg" | head -n 1)"
    [[ -n "$inv" && -e "$ANSIBLE_DIR/$inv" ]] && { echo "$inv"; return; }
  fi
  for inv in inventory inventory.yml inventory.yaml inventory.ini hosts.yml hosts.ini; do
    [[ -e "$ANSIBLE_DIR/$inv" ]] && { echo "$inv"; return; }
  done
  return 0
}

# Le playbook du lab le plus avancé : site.yml (lab roles), sinon deploy.yml (lab deploiement), sinon premier.yml
# (lab ansible).
ansible_playbook() {
  local pb
  for pb in site.yml site.yaml deploy.yml premier.yml playbook.yml playbook.yaml; do
    [[ -f "$ANSIBLE_DIR/$pb" ]] && { echo "$pb"; return; }
  done
  return 0
}

ansible_run() {
  (cd "$ANSIBLE_DIR" && ANSIBLE_CONFIG="$ANSIBLE_DIR/ansible.cfg" ANSIBLE_FORCE_COLOR=0 "$@")
}

rebuild_ansible() {
  local inv pb log="${TMPDIR:-/tmp}/usine-ansible.log" hosts
  title "Inventaire Ansible (project/ansible/)"
  inv="$(ansible_inventory)"
  if [[ -z "$inv" ]]; then
    skip "pas d'inventaire dans project/ansible/"
  elif ! hosts="$(ansible_run ansible-inventory -i "$inv" --list 2>"$log" | jq -r '[.[] | objects | .hosts? // empty | .[]] | unique | join(" ")')"; then
    fail "ansible-inventory ne lit pas $inv. Fin de sa sortie :"
    tail -n 8 "$log" | sed 's/^/      /'
    return 1
  else
    ok "$inv : ${hosts:-aucune machine}"
  fi

  title "Playbook Ansible (project/ansible/)"
  pb="$(ansible_playbook)"
  if [[ -z "$pb" || -z "$inv" ]]; then
    skip "pas de playbook (site.yml, deploy.yml, premier.yml) ou pas d'inventaire dans project/ansible/"
    return 0
  fi
  # Le mot de passe du vault : .vault-pass, créé au lab securite, ignoré par Git.
  # shellcheck disable=SC2016 # « $ANSIBLE_VAULT » est l'en-tête littéral d'un fichier chiffré
  if grep -rqs '^\$ANSIBLE_VAULT' "$ANSIBLE_DIR" && [[ ! -f "$ANSIBLE_DIR/.vault-pass" && ! -f "$USINE_ROOT/.vault-pass" ]]; then
    fail "le projet contient des fichiers chiffrés par Ansible Vault, mais .vault-pass manque."
    hint "crée project/ansible/.vault-pass avec le mot de passe du vault (lab securite), puis relance usine rebuild"
    return 1
  fi
  ensure_lab_key
  info "ansible-playbook $pb…"
  if ! ansible_run ansible-playbook -i "$inv" "$pb" >"$log" 2>&1; then
    fail "ansible-playbook échoue. Fin de sa sortie :"
    tail -n 15 "$log" | sed 's/^/      /'
    return 1
  fi
  ok "$(grep -E 'ok=[0-9]+' "$log" | sed 's/^ *//' | tr -s ' ' | paste -sd ';' -)"
}

require_docker
echo "usine rebuild — reconstruction depuis project/"

if [[ $# -gt 0 ]]; then
  for env in "$@"; do
    require_env "$env"
    env_has_tf "$env" || die "project/infra/envs/$env/ ne contient aucun fichier .tf."
  done
  envs=("$@")
else
  mapfile -t envs < <(declared_envs)
fi

if [[ "${#envs[@]}" -eq 0 ]]; then
  title "Infrastructure (project/infra/envs/)"
  skip "aucun environnement décrit en Terraform pour l'instant"
fi
for env in "${envs[@]}"; do
  rebuild_env "$env" || die "reconstruction de $env interrompue."
done

if [[ -d "$ANSIBLE_DIR" ]]; then
  rebuild_ansible || die "configuration Ansible interrompue."
else
  title "Configuration Ansible (project/ansible/)"
  skip "pas de project/ansible/"
fi

# Une épreuve en cours survit au rebuild : l'incident est réinjecté (usine incident).
if [[ -f "$USINE_ROOT/.usine/incident" ]]; then
  usine incident resume
fi

echo
ok "Reconstruction terminée. usine status pour voir ce qui tourne."
