resource "docker_image" "server" {
  name         = "ghcr.io/othila-academy/iac-labs-server:1.0.0@sha256:7939cb3e270debb4f04683e61498e5e496aed759cc15b2b5cdee444551c7eac3"
  keep_locally = true
}

resource "docker_container" "web" {
  name     = "prod-web-1"
  hostname = "prod-web-1"
  image    = docker_image.server.image_id

  networks_advanced {
    name = docker_network.front.name
  }
}