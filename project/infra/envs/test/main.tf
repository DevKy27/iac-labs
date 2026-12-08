# L'environnement test : le module plateforme, à sa taille.
module "plateforme" {
  source      = "../../modules/plateforme"
  env         = "test"
  web_count   = var.web_count
  lb_port     = var.lb_port
  db_password = var.db_password
}
