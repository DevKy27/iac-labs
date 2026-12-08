resource "docker_image" "postgres" {
  name         = "postgres:18-alpine@sha256:0115267ab5a509022df9319c77be365cef335adb71556c75f60f5360ee247e71"
  keep_locally = true
}

resource "docker_volume" "db" {
  name = "${var.env}-db-data"
}

resource "docker_container" "db" {
  name  = "${var.env}-db"
  image = docker_image.postgres.image_id
  env = [
    "POSTGRES_DB=reservations",
    "POSTGRES_USER=reservations",
    "POSTGRES_PASSWORD=${var.db_password}",
  ]
  networks_advanced {
    name = docker_network.back.name
  }
  volumes {
    volume_name    = docker_volume.db.name
    container_path = "/var/lib/postgresql"
  }
  # Garde-fou : la base n'est jamais publiée. Si quelqu'un ajoute un bloc ports, le plan échoue.
  lifecycle {
    postcondition {
      condition     = length(self.ports) == 0
      error_message = "La base ne doit publier aucun port : seuls les serveurs web la joignent, par le réseau back."
    }
  }
}
