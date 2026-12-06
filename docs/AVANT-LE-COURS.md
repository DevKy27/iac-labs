# Avant le cours : trois étapes, puis une ligne à envoyer

**À faire chez toi, avant mardi 8 décembre à 20 h.** Compte 30 à 45 minutes, dont une bonne partie de
téléchargement pendant laquelle tu n'as rien à faire : **environ 1,2 Go en tout**. Fais-le sur une bonne
connexion. Le mercredi matin, le réseau de la salle ne suffira pas pour tout le monde à la fois.

Il te faut un ordinateur dont tu es administrateur, avec **8 Go de mémoire** et **15 Go de disque libres**, et un
**compte GitHub** (gratuit : <https://github.com/signup>).

## Étape 1 : installer Docker et VS Code (15 à 20 minutes)

- **Windows 10 ou 11** : dans PowerShell ouvert en administrateur, `wsl --install`, puis redémarre et crée
  l'utilisateur Ubuntu demandé. Installe [Docker Desktop](https://www.docker.com/products/docker-desktop/) (laisse
  « Use WSL 2 » coché), puis dans Docker Desktop : *Settings > Resources > WSL integration*, active **Ubuntu**.
  Installe [VS Code](https://code.visualstudio.com/) et ses extensions **WSL** et **Dev Containers**.
- **macOS** : [Docker Desktop](https://www.docker.com/products/docker-desktop/) (la version de ta puce), puis
  *Settings > Resources > Memory* : **4 Go** au moins. [VS Code](https://code.visualstudio.com/) et l'extension
  **Dev Containers**.
- **Linux** : [Docker Engine](https://docs.docker.com/engine/install/), `sudo usermod -aG docker $USER` puis
  reconnecte-toi ; VS Code et l'extension **Dev Containers**.

**Tu dois voir** : Docker Desktop démarré (sous Linux, `docker run --rm hello-world` répond) et l'extension
Dev Containers dans VS Code.

## Étape 2 : récupérer le cours et ouvrir l'environnement (5 à 15 minutes selon ta connexion)

Docker lancé, dans un terminal (**le terminal Ubuntu** sous Windows, jamais sur `C:\` ni sous `/mnt/c`) :

```bash
git clone https://github.com/othila-academy/iac-labs.git
cd iac-labs
code .
```

VS Code propose **« Reopen in Container »** : accepte (sinon `F1`, puis *Dev Containers: Reopen in Container*).
La première fois, il télécharge environ 800 Mo : l'environnement du cours (360 Mo), le serveur de VS Code et
quatre extensions. Rien n'est construit sur ton poste. Les ouvertures suivantes prennent quelques secondes.

**Tu dois voir** : en bas à gauche, « Dev Container: iac-labs ». Dans un terminal de VS Code
(*Terminal > Nouveau terminal*), `usine help` affiche la liste des commandes.

## Étape 3 : télécharger les images et vérifier ton poste (2 à 5 minutes)

Dans ce même terminal :

```bash
usine pull
usine doctor
```

`usine pull` télécharge les images des trois jours (environ 300 Mo) et affiche sa progression. Interrompu, il
reprend où il s'était arrêté : relance-le. `usine doctor` vérifie le poste ligne par ligne (`✓` bon, `⚠` à
regarder, `✗` bloquant, avec le geste à faire en dessous).

**Tu dois voir** : « Résultat : poste prêt », puis une ligne qui commence par `iac-labs |`.
Deux `⚠` sont normaux à ce stade : GitHub et l'identité Git se règlent le mercredi matin.

## La ligne à envoyer, avant mardi 20 h

Copie **la dernière ligne** de `usine doctor`, celle qui commence par `iac-labs |`, et envoie-la au formateur
en réponse au message qui t'a transmis ce document. Par exemple :

```text
iac-labs | PRÊT | Windows-WSL2 amd64 | Docker 29.10.1, 3,8 Go | images 4/4 | 0 ✗ 2 ⚠ | dépôt 3f2a1bc | 2026-12-07 19:42 UTC
```

Envoie-la **même si elle dit NON PRÊT** : c'est ce qui permet de t'aider mardi soir plutôt que mercredi en salle.

## Si ça bloque

Ne passe pas plus de 20 minutes sur un blocage : envoie la sortie de `usine doctor`, ou une capture d'écran.

1. **« Docker ne répond pas »**, ou `docker` introuvable : Docker Desktop n'est pas démarré (attends que la
   baleine soit fixe). Sous Windows, vérifie *Settings > Resources > WSL integration > Ubuntu*.
2. **L'ouverture échoue ou n'en finit pas** : `F1` puis *Dev Containers: Rebuild Container*. Sous Windows, si tout
   est très lent, le dépôt est sous `C:\` : clone-le de nouveau dans le terminal Ubuntu, dans `~`.
3. **Ton poste ne peut pas faire tourner Docker** (pas administrateur, trop peu de mémoire) : ouvre le cours dans
   GitHub Codespaces. Sur <https://github.com/othila-academy/iac-labs> : *Code > Codespaces > Create codespace on
   main*, machine **4 cœurs**. Lance `usine pull` puis `usine doctor` dans son terminal et envoie la ligne comme les
   autres. Le quota gratuit couvre une trentaine d'heures : arrête le codespace à chaque pause
   (<https://github.com/codespaces>).

**Mercredi à 9 h**, on ouvre les postes et on lance `usine pull` avant toute autre chose.
