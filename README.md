# Infrastructure as Code : Terraform et Ansible, en labs

Trois jours de labs [othila-lab](https://www.npmjs.com/package/@othila-academy/lab) pour apprendre à décrire, à
reconstruire et à configurer une infrastructure depuis un dépôt Git. Vous êtes l'équipe d'exploitation de
l'agglomération de Valmorin : l'infrastructure de son service de réservation a été montée à la main par un
prestataire parti, et il ne reste qu'un script qui échoue quand on le relance. À la fin, dev, test et prod se
reconstruisent en une commande, le code est testé, les secrets sont chiffrés et une dérive se voit.

Terraform (provider Docker, state dans PostgreSQL), Ansible, TFLint, `terraform test` et Trivy, sans compte cloud :
tout tourne sur votre poste, dans un conteneur de développement.

**Avant le cours : suivez [docs/AVANT-LE-COURS.md](docs/AVANT-LE-COURS.md).** Vous n'installez que Docker,
VS Code et une extension.

Les identifiants, mots de passe et clés présents dans ce dépôt sont **des identifiants de lab, factices** : ils
n'ouvrent que les conteneurs jetables du cours.
