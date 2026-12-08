terraform {
  required_version = ">= 1.10"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "4.7.0"
    }
  }
  # Le state de l'environnement test vit dans tfstate-db (usine up state), schéma test. La chaîne de connexion vient de
  # la variable d'environnement PG_CONN_STR : elle ne s'écrit pas dans le code.
  backend "pg" {
    schema_name = "test"
  }
}

provider "docker" {}
