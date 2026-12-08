# Gabarit du répartiteur

`lb.conf.tftpl` est la configuration nginx du répartiteur `<env>-lb`. Il reçoit une seule variable, `servers` :
la liste des noms des serveurs web (`prod-web-1`, `prod-web-2`…). nginx les joint par leur nom, sur le port 8080,
à travers le réseau `<env>-front`, et répartit les requêtes entre eux.

Tu ne modifies pas ce fichier. Tu l'appelles depuis ton Terraform avec `templatefile()`, et tu déposes le résultat
dans le conteneur avec le bloc `upload` du provider Docker. Rien n'est monté depuis le poste : le contenu passe par
l'API Docker.

Depuis `project/infra/envs/prod/` (ou depuis `project/infra/modules/<module>/` : le chemin est le même, quatre
niveaux au-dessus se trouve la racine du dépôt) :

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
    file = "/etc/nginx/conf.d/default.conf"
    content = templatefile("${path.module}/../../../../infra/lb/lb.conf.tftpl", {
      servers = sort([for c in docker_container.web : c.name])
    })
  }
}
```

À savoir :

- **La liste vient des ressources, pas d'une liste tapée à la main.** Ajoute un serveur : le contenu du gabarit
  change, et `terraform plan` annonce le serveur créé **et** le répartiteur remplacé (un `upload` modifié force le
  remplacement du conteneur).
- **`sort()`** garde le même ordre d'un `plan` à l'autre : sans lui, un ordre différent suffirait à remplacer le
  répartiteur.
- **Image** : `nginx:1.30.8-alpine`, épinglée par condensat dans `infra/images.txt`.
- **Port** : 80 dans le conteneur, publié sur `127.0.0.1` seulement. prod 18080, dev 18081, test 18082. Depuis le
  navigateur du poste : `http://127.0.0.1:18080/`. Depuis le devcontainer : `curl http://prod-lb/`.
