import { requireDocker } from '../../shared/docker.mjs';
import { requireRunning, sshHostname, waitingPage } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Le serveur du prestataire';
export const explain = "prod-web-1 n'a ni mot de passe ni interface. Qu'est-ce qui t'autorise à t'y connecter ?";
export const instructions = `Le prestataire a laissé un script. Lis-le d'abord (il est court), puis lance-le :
  cat infra/legacy/provision.sh
  infra/legacy/provision.sh
Regarde ce qu'il a créé, avec Docker :
  docker ps                  les conteneurs qui tournent : prod-web-1 est un « serveur » du cours
  docker network ls          les réseaux : prod-front
Le devcontainer joint les serveurs par leur nom, sur leur réseau :
  usine attach               rattache le devcontainer aux réseaux *-front (et installe la clé de lab)
  curl http://prod-web-1:8080/
  ssh -i ~/.ssh/usine_lab deploy@prod-web-1
Une fois connecté : hostname, node --version, puis exit. Le serveur est nu : aucun service n'y est déployé, il
répond par une page d'attente. La clé privée de lab est dans infra/keys/ : une clé de cours, sans valeur ailleurs.

À expliquer (npx lab submit demarrage prestataire) : prod-web-1 n'a ni mot de passe ni interface. Qu'est-ce qui t'autorise à t'y connecter ?`;

export const checks = avecIndice('demarrage', 'prestataire', [
  {
    id: 'prestataire-page',
    label: "prod-web-1 répond par sa page d'attente sur le port 8080",
    run: async () => {
      await requireDocker();
      await requireRunning('prod-web-1', 'infra/legacy/provision.sh');
      await waitingPage('prod-web-1');
    }
  },
  {
    id: 'prestataire-ssh',
    label: 'prod-web-1 accepte la clé de lab en SSH (utilisateur deploy)',
    run: async () => {
      await requireRunning('prod-web-1', 'infra/legacy/provision.sh');
      await sshHostname('prod-web-1');
    }
  }
]);

export const hints = [
  'Le script crée un réseau et un serveur. docker ps les montre-t-il ? Le devcontainer est-il sur ce réseau ?',
  'Le devcontainer ne voit un serveur que s’il est sur le même réseau Docker : usine attach l’y rattache. Ensuite, le nom du conteneur suffit.',
  'infra/legacy/provision.sh ; usine attach ; curl http://prod-web-1:8080/ ; ssh -i ~/.ssh/usine_lab deploy@prod-web-1 hostname.'
];

export const points = 10;
