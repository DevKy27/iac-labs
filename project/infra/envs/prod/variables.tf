variable "web_count" {
  type        = number
  description = "Nombre de serveurs web de la production."
  default     = 1
}

variable "server_image" {
  type        = string
  description = "Image des serveurs (épinglée par condensat)."
  default     = "ghcr.io/othila-academy/iac-labs-server:1.0.0@sha256:7939cb3e270debb4f04683e61498e5e496aed759cc15b2b5cdee444551c7eac3"
}

variable "db_password" {
  type        = string
  description = "Mot de passe de la base (identifiant de lab)."
  sensitive   = true
}
