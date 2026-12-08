# Les tests du module plateforme (lab controle), en mode plan : rien n'est créé, aucun nom ne collisionne avec
# tes environnements. Chaque run désigne le module qu'il teste. Depuis project/ :
#   terraform init && terraform test
# (usine verify les lance pour toi.)

# Les entrées du module pour tous les tests : un environnement fictif, « citest ».
variables {
  env          = "citest"
  web_count    = 2
  lb_port      = 18999
  db_password  = "lab-citest-password"
  server_image = "ghcr.io/othila-academy/iac-labs-server:1.0.0"
}

# Un test complet, en exemple : la base ne publie aucun port, et n'est jamais sur front.
run "la_base_nest_jamais_publiee" {
  command = plan
  module {
    source = "./infra/modules/plateforme"
  }
  assert {
    condition     = length(docker_container.db.ports) == 0
    error_message = "La base ne doit publier aucun port."
  }
  assert {
    condition     = alltrue([for n in docker_container.db.networks_advanced : n.name != "citest-front"])
    error_message = "La base ne doit jamais être reliée au réseau front."
  }
}

# Complété (lab controle) : la production a au moins deux serveurs web.
# Le bloc variables d'un run remplace, pour ce run seulement, les valeurs ci-dessus.
run "la_prod_a_au_moins_deux_serveurs" {
  command = plan
  module {
    source = "./infra/modules/plateforme"
  }
  variables {
    env = "prod"
  }
  assert {
    condition     = length(docker_container.web) >= 2
    error_message = "La production doit avoir au moins deux serveurs web."
  }
}

# Complété (lab controle) : chaque serveur web est relié au réseau back.
run "chaque_serveur_est_sur_back" {
  command = plan
  module {
    source = "./infra/modules/plateforme"
  }
  assert {
    condition     = alltrue([for w in docker_container.web : contains([for n in w.networks_advanced : n.name], "citest-back")])
    error_message = "Chaque serveur web doit être relié au réseau back."
  }
}
