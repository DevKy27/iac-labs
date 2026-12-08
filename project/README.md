# Ton projet

Tout ce que tu écris pendant les trois jours vit ici. **Si ce n'est pas dans `project/`, ça n'existe pas** :
`usine rebuild` reconstruit tout depuis ces fichiers.

| Dossier | Contenu | À partir du lab |
|---|---|---|
| `infra/envs/prod/` | le Terraform de la production | `premier-plan` |
| `infra/modules/plateforme/`, `infra/envs/{dev,test}/` | le module commun, et un dossier par environnement | `environnements` |
| `tests/` | les tests Terraform | `controle` |
| `ansible/` | inventaire, playbook, rôle, variables, vault | `ansible` |
| `runbooks/` | tes écrits : `IAC.md`, `SECURITE.md`, `COMPTE-RENDU.md` | J1 au soir |

Ne commite jamais un state (`*.tfstate`), ni `.terraform/`, ni `.vault-pass` : `.gitignore` s'en charge.
