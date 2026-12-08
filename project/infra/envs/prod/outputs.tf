output "servers" {
  description = "Les serveurs web : nom → adresse IP sur le réseau front."
  value       = module.plateforme.servers
}

output "lb" {
  description = "Le répartiteur."
  value       = module.plateforme.lb
}
