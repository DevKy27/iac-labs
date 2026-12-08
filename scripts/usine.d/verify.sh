#!/usr/bin/env bash
# usine: Contrôle le projet sans rien appliquer : fmt, validate, TFLint, terraform test, ansible-lint, Trivy
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"
# shellcheck source=_infra.sh
source "$USINE_D/_infra.sh"

# À partir du lab controle ; c'est aussi ce que lancera le pipeline au module CI/CD. Chaque outil s'annonce ;
# le premier échec arrête tout, avec un code de sortie non nul. Rien n'est créé sur le démon Docker.
INFRA="$PROJECT/infra"
MODULES_DIR="$INFRA/modules"
export TRIVY_SKIP_CHECK_UPDATE=true

[[ -d "$INFRA" ]] || die "pas de project/infra/ : rien à vérifier."
cd "$USINE_ROOT"

# step <libellé> <commande…> : lance la commande, affiche ✓ ou la fin de sa sortie et arrête tout.
step() {
  local label="$1" out
  shift
  if out="$("$@" 2>&1)"; then
    ok "$label"
  else
    fail "$label"
    tail -n 25 <<<"$out" | sed 's/^/      /'
    echo
    die "usine verify s'arrête au premier échec : $label."
  fi
}

# Racines Terraform : chaque environnement, puis chaque module.
mapfile -t envs < <(declared_envs)
modules=()
for dir in "$MODULES_DIR"/*/; do
  [[ -d "$dir" ]] && compgen -G "$dir*.tf" >/dev/null && modules+=("${dir%/}")
done

# Configuration TFLint du projet, si elle existe.
tflint_args=()
for cfg in "$INFRA/.tflint.hcl" "$PROJECT/.tflint.hcl"; do
  [[ -f "$cfg" ]] && { tflint_args=(--config "$cfg"); break; }
done

# lint <libellé> <dossier> : TFLint échoue sur une erreur ; ses avertissements s'affichent sans arrêter la suite
# (TFLint sans avertissement est un bonus du lab controle).
lint() {
  local label="$1" dir="$2" out
  step "$label" tflint --chdir="$dir" --minimum-failure-severity=error --no-color "${tflint_args[@]}"
  out="$(tflint --chdir="$dir" --no-color "${tflint_args[@]}" 2>&1 || true)"
  if grep -q '^Warning' <<<"$out"; then
    grep -E '^(Warning|Notice):' <<<"$out" | sed 's/^/      ⚠ /'
  fi
}

title "1/6 terraform fmt -check -recursive project/infra"
step "format conforme" terraform fmt -check -recursive -diff -no-color project/infra

title "2/6 terraform validate (chaque environnement)"
[[ "${#envs[@]}" -gt 0 ]] || info "— aucun environnement dans project/infra/envs/"
for env in "${envs[@]}"; do
  step "$env : init sans backend" terraform -chdir="$ENVS_DIR/$env" init -backend=false -input=false -no-color
  step "$env : validate" terraform -chdir="$ENVS_DIR/$env" validate -no-color
done

title "3/6 TFLint (chaque environnement, chaque module)"
for env in "${envs[@]}"; do
  lint "$env : tflint" "$ENVS_DIR/$env"
done
for mod in "${modules[@]}"; do
  lint "module ${mod##*/} : tflint" "$mod"
done

title "4/6 terraform test (là où il y a des *.tftest.hcl)"
tested=0
for dir in "${envs[@]/#/$ENVS_DIR/}" "${modules[@]}"; do
  compgen -G "$dir/*.tftest.hcl" >/dev/null || compgen -G "$dir/tests/*.tftest.hcl" >/dev/null || continue
  tested=1
  step "${dir#"$PROJECT"/} : init" terraform -chdir="$dir" init -backend=false -input=false -no-color
  step "${dir#"$PROJECT"/} : terraform test" terraform -chdir="$dir" test -no-color
done
# Les tests rangés à part dans project/tests/ se lancent depuis project/ : chaque bloc run y désigne le code qu'il
# teste (module { source = "./infra/modules/plateforme" }).
if compgen -G "$PROJECT/tests/*.tftest.hcl" >/dev/null; then
  tested=1
  step "project/tests : init" terraform -chdir="$PROJECT" init -backend=false -input=false -no-color
  step "project/tests : terraform test" terraform -chdir="$PROJECT" test -no-color
fi
((tested)) || info "— aucun fichier *.tftest.hcl"

title "5/6 ansible-lint (project/ansible/)"
if [[ -d "$PROJECT/ansible" ]]; then
  # shellcheck disable=SC2016 # $1 est développé par le bash -c
  step "ansible-lint" bash -c 'cd "$1" && ANSIBLE_CONFIG="$1/ansible.cfg" ansible-lint --nocolor' _ "$PROJECT/ansible"
else
  info "— pas de project/ansible/"
fi

title "6/6 trivy config project/infra"
step "aucun défaut de configuration" trivy config --exit-code 1 --quiet project/infra

echo
ok "usine verify : tout passe."
