# Corrigé — `etat`

## La solution en un écran

Une seule modification dans le code : le backend, dans `project/infra/envs/prod/versions.tf`.

```hcl
terraform {
  required_version = ">= 1.10"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "4.7.0"
    }
  }
  backend "pg" {
    schema_name = "prod"
  }
}
```

Puis les gestes :

- `usine up state` démarre la base.
- `terraform init -migrate-state` copie le state local dans tfstate-db (réponds `yes`).
- `rm terraform.tfstate*` supprime les deux fichiers locaux.
- `usine incident derive`, puis `terraform plan` : un serveur à redémarrer (`~`) et `prod-db` à recréer (`+`). Le volume n'a pas bougé.
- `terraform apply`, puis `plan` qui doit rendre 0. S'il reste une sortie à changer, relance `apply`.

La chaîne de connexion n'est pas dans le code. Terraform la lit dans `PG_CONN_STR` : un secret ne s'écrit pas dans un bloc `backend`.

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| `Backend initialization required` | le bloc `backend` a changé depuis le dernier `init` | `terraform init -migrate-state` |
| `plan` veut **tout créer** après la migration | `init -reconfigure` (ou un `no` à la question) : le state local n'a pas été copié | `terraform init -migrate-state` tant que le `.backup` existe encore ; sinon, demande au formateur |
| `failed to connect … tfstate-db` | la base n'est pas démarrée, ou le devcontainer n'est plus sur le réseau `usine` | `usine up state`, `usine attach` |
| `Error acquiring the state lock` alors que personne ne travaille | un `apply` laissé en attente dans un autre terminal | réponds `no` dans ce terminal ; avec `pg`, le verrou tombe quand la connexion se ferme |
| Le mot de passe traîne encore sur le poste | `terraform.tfstate.backup` n'a pas été supprimé | `rm project/infra/envs/prod/terraform.tfstate*` |

## Ce que ça ne sait pas encore faire

Il n'y a qu'un environnement, la production. Pour un environnement de test identique, il faudrait copier tout le dossier (lab `environnements`).
