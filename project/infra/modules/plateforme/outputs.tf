output "servers" {
  description = "Les serveurs web : nom → adresse IP sur le réseau front."
  value = {
    for name, c in docker_container.web :
    name => one([for n in c.network_data : n.ip_address if n.network_name == docker_network.front.name])
  }
}

output "lb" {
  description = "Le répartiteur : son nom et l'adresse où le joindre depuis le poste."
  value       = { name = docker_container.lb.name, url = "http://localhost:${var.lb_port}/" }
}
