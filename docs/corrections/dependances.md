# Corrigé — `dependances`

## La solution en un écran

- `reseau.tf` : `prod-front`, et `prod-back` avec `internal = true`.
- `serveur.tf` : chaque serveur web a deux blocs `networks_advanced` (front, puis back).
- `base.tf` : image postgres (`keep_locally`), volume `prod-db-data`, conteneur `prod-db` sur **back seulement**,
  `env` avec `POSTGRES_PASSWORD=${var.db_password}`, bloc `volumes`, **aucun bloc `ports`**.
- `repartiteur.tf` :

```hcl
resource "docker_container" "lb" {
  name  = "prod-lb"
  image = docker_image.nginx.image_id
  networks_advanced {
    name = docker_network.front.name
  }
  ports {
    internal = 80
    external = 18080
    ip       = "127.0.0.1"
  }
  upload {
    file    = "/etc/nginx/conf.d/default.conf"
    content = templatefile("${path.module}/../../../../infra/lb/lb.conf.tftpl", { servers = sort(local.web_names) })
  }
}
```

- `terraform.tfvars` : `db_password = "lab-prod-password"`, en clair : c'est la dette du lab, remboursée au lab
  `securite`.

`terraform plan -var web_count=3` : `prod-web-3` créé, `prod-lb` remplacé (sa configuration a changé).

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| Le répartiteur ne sert qu'un serveur | la liste est écrite en dur dans `servers` | `servers = sort(local.web_names)` |
| `nginx: [emerg] host not found in upstream "prod-web-1"` | le répartiteur démarre sur un réseau où les serveurs ne sont pas | `prod-lb` et les serveurs web partagent `prod-front` |
| La sortie `servers` donne des adresses en `prod-back` | `network_data[0]` : avec deux réseaux, la première entrée n'est plus celle de front | filtrer `network_data` sur `docker_network.front.name` (lab `variables`) |
| La base répond depuis `prod-front` | `prod-db` relié à front, ou un port publié | un seul `networks_advanced` (back), aucun `ports` |

## Ce que ça ne sait pas encore faire

Le state est un fichier sur ton poste, qui contient le mot de passe de la base en clair, et que personne d'autre
ne peut utiliser (lab `etat`).
