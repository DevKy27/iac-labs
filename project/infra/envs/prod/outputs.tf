output "servers" {
  description = "Les serveurs web : nom → adresse IP sur prod-front."
  value = { for name, c in docker_container.web :
    name => one([for n in c.network_data : n.ip_address if n.network_name == docker_network.front.name]) }
}
