# Corrigé — `variables`

## La solution en un écran

```hcl
variable "web_count" {
  type        = number
  description = "Nombre de serveurs web de la production."
  default     = 1
}

locals {
  web_names = [for i in range(var.web_count) : "prod-web-${i + 1}"]
}

resource "docker_container" "web" {
  for_each = toset(local.web_names)
  name     = each.key
  hostname = each.key
  image    = docker_image.server.image_id       # docker_image.server prend var.server_image
  networks_advanced {
    name = docker_network.front.name
  }
}

output "servers" {
  value = { for name, c in docker_container.web : name => c.network_data[0].ip_address }
}
```

`terraform.tfvars` : `web_count = 2`. `terraform plan -var web_count=3` : 1 à ajouter, 0 à détruire.

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| Le plan détruit puis recrée `prod-web-1` | son adresse change : `docker_container.web` devient `docker_container.web["prod-web-1"]` | c'est attendu ici ; en production, un bloc `moved` l'éviterait (lab `etat`) |
| `Invalid for_each argument` | `for_each` reçoit une liste | `toset(local.web_names)` |
| `-var web_count=3` ne change rien | la valeur est passée après un `apply` déjà fait à 3, ou `terraform.tfvars` est ailleurs | `terraform.tfvars` dans `project/infra/envs/prod/`, appliqué à 2 |

## Ce que ça ne sait pas encore faire

Tous les serveurs sont sur un seul réseau, sans base ni répartiteur (lab `dependances`).
