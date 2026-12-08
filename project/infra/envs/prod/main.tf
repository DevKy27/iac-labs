# L'environnement prod : le module plateforme, à sa taille.
module "plateforme" {
  source      = "../../modules/plateforme"
  env         = "prod"
  web_count   = var.web_count
  lb_port     = var.lb_port
  db_password = var.db_password
}
