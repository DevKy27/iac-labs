locals {
  web_names = [for i in range(var.web_count) : "${var.env}-web-${i + 1}"]
}

resource "docker_image" "server" {
  name         = var.server_image
  keep_locally = true
}

resource "docker_container" "web" {
  for_each = toset(local.web_names)
  name     = each.key
  hostname = each.key
  image    = docker_image.server.image_id
  # L'environnement, lisible sur chaque serveur : docker ps --filter label=env=dev
  labels {
    label = "env"
    value = var.env
  }
  networks_advanced {
    name = docker_network.front.name
  }
  networks_advanced {
    name = docker_network.back.name
  }
}
