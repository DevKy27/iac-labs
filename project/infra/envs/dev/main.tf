# L'environnement dev : le module plateforme, à sa taille.
module "plateforme" {
  source      = "../../modules/plateforme"
  env         = "dev"
  web_count   = var.web_count
  lb_port     = var.lb_port
  db_password = var.db_password
}
