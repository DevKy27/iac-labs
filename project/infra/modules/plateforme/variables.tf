variable "env" {
  type        = string
  description = "Nom de l'environnement (dev, test, prod) : il préfixe chaque ressource."
}

variable "web_count" {
  type        = number
  description = "Nombre de serveurs web."
  default     = 1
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

variable "server_image" {
  type        = string
  description = "Image des serveurs (épinglée par condensat)."
  default     = "ghcr.io/othila-academy/iac-labs-server:1.0.0@sha256:7939cb3e270debb4f04683e61498e5e496aed759cc15b2b5cdee444551c7eac3"
}
