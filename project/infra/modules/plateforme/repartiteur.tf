resource "docker_image" "nginx" {
  name         = "nginx:1.30.8-alpine@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3"
  keep_locally = true
}

resource "docker_container" "lb" {
  name  = "${var.env}-lb"
  image = docker_image.nginx.image_id
  networks_advanced {
    name = docker_network.front.name
  }
  ports {
    internal = 80
    external = var.lb_port
    ip       = "127.0.0.1"
  }
  # La configuration est produite à partir de la liste des serveurs, et déposée sans monter de fichier.
  upload {
    file    = "/etc/nginx/conf.d/default.conf"
    content = templatefile("${path.module}/../../../../infra/lb/lb.conf.tftpl", { servers = sort(local.web_names) })
  }
}
