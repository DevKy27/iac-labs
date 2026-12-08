variable "env" {
  type        = string
  description = "Nom de l'environnement (dev, test, prod) : il préfixe chaque ressource."
}

variable "web_count" {
  type        = number
  description = "Nombre de serveurs web."
  default     = 1
  validation {
    condition     = var.web_count >= 1 && var.web_count <= 5
    error_message = "web_count doit être compris entre 1 et 5 : sans serveur, le répartiteur ne démarre pas."
  }
}

variable "lb_port" {
  type        = number
  description = "Port du répartiteur, publié sur 127.0.0.1."
  validation {
    condition     = var.lb_port >= 18000 && var.lb_port <= 18999
    error_message = "lb_port doit être entre 18000 et 18999, la plage réservée aux répartiteurs du cours."
  }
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
