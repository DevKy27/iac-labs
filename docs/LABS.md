# Les labs du cours

Trois jours, douze labs, un seul fil rouge : l'infrastructure du service de réservation des médiathèques de
Valmorin. Chaque lab part de ce que le précédent a laissé. Tout se passe dans le terminal du devcontainer.

**La règle des trois jours : si ce n'est pas dans `project/`, ça n'existe pas.** Serveurs, réseaux, bases et
répartiteurs sont jetables ; `usine rebuild` reconstruit tout depuis tes fichiers.

## Le parcours

| Séance | Lab | Ce que tu produis | Dans `project/` |
|---|---|---|---|
| J1 matin | `demarrage` | Ton poste vérifié, ton fork du cours, le serveur du prestataire rejoint | — |
| J1 matin | `premier-plan` | Un réseau et un serveur décrits, créés, détruits, recréés | `infra/envs/prod/` |
| J1 après-midi | `variables` | Le nombre de serveurs piloté par une variable, des sorties | `infra/envs/prod/` |
| J1 après-midi | `dependances` | Réseaux front et back, base isolée, répartiteur devant les serveurs | `infra/envs/prod/` |
| J2 matin | `etat` | Le state partagé et verrouillé dans `tfstate-db`, une dérive détectée et corrigée | `infra/envs/prod/` |
| J2 après-midi | `environnements` | Un module, trois environnements : dev, test, prod | `infra/modules/`, `infra/envs/` |
| J2 après-midi | `controle` | Validations, tests, et `usine verify` qui refuse un code faux | `infra/`, `tests/` |
| J3 matin | `ansible` | Un inventaire généré par Terraform, un premier playbook | `ansible/` |
| J3 matin | `deploiement` | Le service déployé sur dev, tâche après tâche | `ansible/` |
| J3 matin | `roles` | Un rôle, un gabarit, un handler : les trois environnements servis | `ansible/` |
| J3 après-midi | `securite` | Les secrets chiffrés, le code scanné | `ansible/`, `infra/`, `runbooks/SECURITE.md` |
| J3 après-midi | `epreuve` | L'épreuve individuelle, livrée le vendredi | `runbooks/COMPTE-RENDU.md` |

Hors parcours : le lab `docker` (20 minutes, sans points), pour revoir l'essentiel de Docker si besoin.

Chaque lab a des étapes obligatoires (le socle) et, à la fin, des étapes `bonus-…` facultatives.

## Les commandes `lab`

```bash
npx lab start <lab>            # TOUJOURS en premier : la fiche, et le départ de la mesure de durée du lab
npx lab check <lab> [étape]    # lance les checks ; la première étape te demande d'abord une prédiction
npx lab hint <lab> <étape>     # l'indice suivant (trois par étape : piste, méthode, quasi-solution)
npx lab submit <lab> <étape>   # au vert : ton explication, et les points de l'étape
npx lab progress               # où tu en es
npx lab catchup <lab>          # repartir du début d'un lab, depuis la solution du précédent
npx lab update                 # les fiches et checks du jour (chaque matin)
```

Les points d'une étape sont acquis au premier `submit` fait au vert. Un indice coûte 10 %, 25 % puis 50 % de
l'étape, selon le plus haut révélé. Un check qui échoue dit ce qu'il attendait, ce qu'il a constaté, et
comment ouvrir l'indice de l'étape : **bloqué, ouvre l'indice avant d'appeler**.

## Les commandes `usine`

```bash
usine doctor              # le poste est-il prêt ?
usine pull                # les images des trois jours
usine attach              # rattache le devcontainer aux réseaux des serveurs, installe la clé de lab
usine detach [env]        # l'en détache (par défaut : prod), pour supprimer un réseau à la main
usine rebuild [env…]      # reconstruit tout depuis project/ : après lab init et après chaque lab catchup
usine status              # ce qui tourne
usine down [env…]         # détruit un environnement (sans argument : tous, jamais tfstate-db)
usine up state            # la base du state partagé, tfstate-db (lab etat)
usine incident <nom>      # la dérive du lab etat ; l'épreuve
usine verify              # format, validation, lint, tests, scan : ce que lancera un pipeline (lab controle)
```

## Rattraper un lab

À la fin de chaque créneau, ceux qui ne sont pas au vert repartent du début du lab suivant :

```bash
git add -A && git commit -m "Mon travail sur <lab>"   # lab catchup exige un arbre propre
npx lab catchup <lab suivant>
usine rebuild
```

Puis lis `docs/corrections/<lab précédent>.md` : la solution en un écran et les erreurs classiques. Ton travail
reste sur ta branche ; tu continues sur la nouvelle (`catchup-<lab>`).

## Si l'outil ne répond pas

Chaque fiche se suffit : `npx lab start <lab>` l'affiche, et la solution d'un lab se lit dans Git :
`git diff solution/<lab précédent> solution/<lab>`.
