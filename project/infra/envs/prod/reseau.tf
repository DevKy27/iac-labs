resource "docker_network" "front" {
  name = "prod-front"
}

# Interne : aucune sortie vers l'extérieur. Seuls les serveurs web y rejoignent la base.
resource "docker_network" "back" {
  name     = "prod-back"
  internal = true
}
