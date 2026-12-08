resource "docker_network" "front" {
  name = "${var.env}-front"
}

# Interne : aucune sortie vers l'extérieur. Seuls les serveurs web y rejoignent la base.
resource "docker_network" "back" {
  name     = "${var.env}-back"
  internal = true
}
