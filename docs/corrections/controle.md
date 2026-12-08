# Corrigé — `controle`

## La solution en un écran

Dans `modules/plateforme/variables.tf`, deux validations :

```hcl
validation {
  condition     = var.web_count >= 1 && var.web_count <= 5
  error_message = "web_count doit être compris entre 1 et 5 : sans serveur, le répartiteur ne démarre pas."
}
# et pour lb_port : var.lb_port >= 18000 && var.lb_port <= 18999
```

Dans `modules/plateforme/base.tf`, à la fin de `docker_container.db`, le garde-fou :

```hcl
lifecycle {
  postcondition {
    condition     = length(self.ports) == 0
    error_message = "La base ne doit publier aucun port : seuls les serveurs web la joignent, par le réseau back."
  }
}
```

Dans `project/tests/plateforme.tftest.hcl`, les deux tests complétés :

```hcl
assert {
  condition     = length(docker_container.web) >= 2
  error_message = "La production doit avoir au moins deux serveurs web."
}
assert {
  condition     = alltrue([for w in docker_container.web : contains([for n in w.networks_advanced : n.name], "citest-back")])
  error_message = "Chaque serveur web doit être relié au réseau back."
}
```

`usine verify` enchaîne `fmt`, `validate`, TFLint, `terraform test`, puis `ansible-lint` et Trivy, et rend 0.

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| `fautif.tfvars` passe toujours | la validation est écrite dans `envs/dev/variables.tf` (ou dans un seul environnement) | la règle vit dans le module : elle vaut pour les trois |
| Un `check { … }` ne bloque rien | un bloc `check` n'émet qu'un avertissement | `postcondition` dans `lifecycle` : le plan échoue |
| Le test passe, même module saboté | l'`assert` ne lit rien de ce qui peut casser (`condition = true`), ou nomme `prod-back` au lieu de `citest-back` | casser le module une fois à la main : le test doit échouer |
| `usine verify` échoue au format | un fichier mal indenté | `terraform fmt -recursive project/infra` |

## Ce que ça ne sait pas encore faire

Les serveurs sont décrits et contrôlés, mais ils sont nus : aucun service n'y est déployé (J3, Ansible).
