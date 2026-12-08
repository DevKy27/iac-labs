output "servers" {
  description = "Les serveurs web : nom → adresse IP."
  value       = { for name, c in docker_container.web : name => c.network_data[0].ip_address }
}
