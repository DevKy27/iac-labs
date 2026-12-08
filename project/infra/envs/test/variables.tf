variable "web_count" {
  type        = number
  description = "Nombre de serveurs web."
}

variable "lb_port" {
  type        = number
  description = "Port du répartiteur, publié sur 127.0.0.1."
}

variable "db_password" {
  type        = string
  description = "Mot de passe de la base (identifiant de lab)."
  sensitive   = true
}
