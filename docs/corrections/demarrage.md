# Corrigé — `demarrage`

Rien à écrire dans `project/` : ce lab prépare le poste, le dépôt et les gestes.

## La solution en un écran

```bash
usine pull && usine doctor               # « poste prêt »
gh auth login && gh auth status
gh repo fork --remote                    # origin = ton fork, upstream = le cours
npx lab join && npx lab init && npx lab start demarrage
usine rebuild
git push -u origin my-project
infra/legacy/provision.sh                # le serveur du prestataire : réseau prod-front, serveur prod-web-1
usine attach                             # le devcontainer rejoint prod-front, la clé de lab est installée
curl http://prod-web-1:8080/             # page d'attente
ssh -i ~/.ssh/usine_lab deploy@prod-web-1 hostname
ssh -i ~/.ssh/usine_lab deploy@prod-web-1 "echo 'Équipe exploitation' > /etc/reservations/banniere.txt"
```

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| `curl: (6) Could not resolve host: prod-web-1` | le devcontainer n'est pas sur le réseau du serveur | `usine attach`, puis le nom suffit |
| `lab init` : « tag base introuvable » | les étiquettes du cours ne sont pas arrivées avec le fork | `git fetch upstream --tags`, puis recommencer |
| `Permission denied (publickey)` | la clé de lab n'est pas désignée, ou pas installée | `usine attach`, puis `ssh -i ~/.ssh/usine_lab …` |

## Ce que ça ne sait pas encore faire

Le serveur du prestataire n'est décrit nulle part : relancer son script casse (lab `premier-plan`).
