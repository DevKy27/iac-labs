# Corrigé — `premier-plan`

## La solution en un écran

`project/infra/envs/prod/` : `versions.tf` (provider `kreuzwerker/docker` 4.7.0, bloc `provider "docker" {}`),
`reseau.tf` et `serveur.tf`.

```hcl
resource "docker_network" "front" {
  name = "prod-front"
}

resource "docker_image" "server" {
  name         = "ghcr.io/othila-academy/iac-labs-server:1.0.0@sha256:…"   # celle d'infra/images.txt
  keep_locally = true
}

resource "docker_container" "web" {
  name     = "prod-web-1"
  hostname = "prod-web-1"
  image    = docker_image.server.image_id
  networks_advanced {
    name = docker_network.front.name      # une référence : Terraform crée le réseau d'abord
  }
}
```

Puis `terraform init`, `plan` (3 à créer), `apply`, `plan -detailed-exitcode` (0), `usine down prod` (il détache le
devcontainer puis lance `terraform destroy`), `apply`, `usine attach` (le devcontainer rejoint le nouveau `prod-front`).

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| `apply` : « Conflict. The container name "/prod-web-1" is already in use » | le serveur du prestataire existe encore : Terraform ne connaît que son state | `docker rm -f prod-web-1 ; usine detach prod ; docker network rm prod-front`, puis `apply` |
| `docker network rm prod-front` : « network prod-front has active endpoints » | le devcontainer y est rattaché (`usine attach`) | `usine detach prod`, puis `docker network rm prod-front` |
| `curl` après la reconstruction : « Could not resolve host: prod-web-1 » | `usine down` a détaché le devcontainer ; le nouveau `prod-front` ne le connaît pas | `usine attach` |
| `ssh` répond, mais `hostname` rend un identifiant au lieu de `prod-web-1` | `hostname` absent du conteneur | `hostname = "prod-web-1"` ; `apply` remplace le conteneur |
| `terraform destroy` : « timeout while waiting for state to become 'removed' » sur le réseau | le devcontainer est encore rattaché à `prod-front` : Docker refuse de supprimer un réseau utilisé | `usine down prod` détache, puis détruit |
| `destroy` puis `apply` retéléchargent l'image | `keep_locally` absent : `destroy` supprime l'image | `keep_locally = true` |

## Ce que ça ne sait pas encore faire

Un second serveur demande de recopier un bloc : le nom est écrit en dur (lab `variables`).
