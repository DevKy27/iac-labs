# Le code de la production est passé dans le module plateforme : chaque ressource change d'adresse dans le state.
# Ces blocs moved le disent à Terraform, qui déplace au lieu de détruire puis recréer. Fichier fourni par le lab
# environnements (.othila-lab/labs/environnements/deplacements.tf).
moved {
  from = docker_network.front
  to   = module.plateforme.docker_network.front
}

moved {
  from = docker_network.back
  to   = module.plateforme.docker_network.back
}

moved {
  from = docker_image.server
  to   = module.plateforme.docker_image.server
}

moved {
  from = docker_container.web
  to   = module.plateforme.docker_container.web
}

moved {
  from = docker_image.postgres
  to   = module.plateforme.docker_image.postgres
}

moved {
  from = docker_volume.db
  to   = module.plateforme.docker_volume.db
}

moved {
  from = docker_container.db
  to   = module.plateforme.docker_container.db
}

moved {
  from = docker_image.nginx
  to   = module.plateforme.docker_image.nginx
}

moved {
  from = docker_container.lb
  to   = module.plateforme.docker_container.lb
}
