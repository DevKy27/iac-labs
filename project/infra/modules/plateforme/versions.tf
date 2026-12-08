# Le module déclare le provider dont il a besoin ; il ne le configure pas : c'est la racine qui l'appelle qui le fait.
terraform {
  required_version = ">= 1.10"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "4.7.0"
    }
  }
}
