# Corrigé — `environnements`

## La solution en un écran

```
project/infra/modules/plateforme/   versions.tf (required_providers seul), variables.tf (env, web_count, lb_port,
                                    db_password, server_image), reseau.tf, serveur.tf, base.tf, repartiteur.tf,
                                    outputs.tf (servers, lb)
project/infra/envs/<env>/           versions.tf (provider + backend "pg" { schema_name = "<env>" }), main.tf,
                                    variables.tf, outputs.tf, terraform.tfvars
project/infra/envs/prod/            + deplacements.tf (les blocs moved fournis)
```

Dans le module, chaque nom s'écrit `"${var.env}-…"`, et le port publié est `var.lb_port`.

L'appel du module, identique dans les trois environnements à `env` près :

```hcl
module "plateforme" {
  source      = "../../modules/plateforme"
  env         = "dev"
  web_count   = var.web_count
  lb_port     = var.lb_port
  db_password = var.db_password
}
```

| | dev | test | prod |
|---|---|---|---|
| `web_count` | 1 | 1 | 2 |
| `lb_port` | 18081 | 18082 | 18080 |
| schéma de tfstate-db | `dev` | `test` | `prod` |

L'étape promotion ajoute au serveur web du module `labels { label = "env", value = var.env }`. Le changement s'applique en dev, puis en test, puis en prod. Le plan annonce `-/+` : un serveur recréé.

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| La copie de prod annonce `No changes` | le bloc `backend` copié pointe encore vers le schéma `prod` : la copie pilote la production | un `schema_name` par environnement ; ne jamais `apply` dans une copie |
| Le plan de prod veut détruire et recréer 10 ressources | les adresses ont changé (`module.plateforme.…`) et rien ne le dit à Terraform | `deplacements.tf` : un bloc `moved` par ressource |
| `Provider configuration not present` ou un provider en double | un bloc `provider` ou `backend` dans le module | le module ne déclare que `required_providers` ; le reste vit dans `envs/<env>/` |
| `port is already allocated` en dev | `lb_port` oublié dans le `terraform.tfvars` de dev, ou 18080 recopié | un port par environnement : 18081, 18082 |
| `Module not installed` | nouveau module, ou source modifiée | `terraform init` dans chaque environnement |

## Ce que ça ne sait pas encore faire

Rien ne dit que le code est juste avant de l'appliquer. Un `tfvars` avec zéro serveur passerait le plan (lab `controle`).
