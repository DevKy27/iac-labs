import { assert } from '@othila-academy/lab';
import { requireDocker } from '../../shared/docker.mjs';
import { run } from '../../shared/run.mjs';
import { prestataireServers } from '../../shared/serveurs.mjs';
import { hasCode, stateList } from '../../shared/terraform.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Relancer le script du prestataire';
export const explain = 'Pourquoi provision.sh échoue-t-il la seconde fois, et que faudrait-il lui ajouter pour qu’il ne casse plus ?';
export const instructions = `Le serveur du prestataire tourne depuis le lab demarrage. Relance son script, comme le ferait un collègue qui
« remet en place » la production :
  infra/legacy/provision.sh
Lis l'erreur. Puis nettoie tout ce que le prestataire a créé, à la main, une dernière fois :
  docker rm -f prod-web-1
  usine detach prod      le devcontainer est rattaché à prod-front (usine attach) : Docker refuserait de le supprimer
  docker network rm prod-front
  docker ps -a ; docker network ls      plus rien de prod
À partir d'ici, plus aucune commande docker run pour la production : c'est le code qui la décrit.

À expliquer (npx lab submit premier-plan relancer) : pourquoi provision.sh échoue-t-il la seconde fois, et que faudrait-il lui ajouter pour qu'il ne casse plus ?`;

export const prediction = {
  promptId: 'iac-premier-plan-relancer',
  question: 'Que fait provision.sh si on le relance alors que tout existe déjà ?',
  choices: ['il crée un second serveur', 'il échoue : les noms sont déjà pris', 'il ne fait rien : tout existe déjà'],
  expected: 'il échoue : les noms sont déjà pris'
};

export const checks = avecIndice('premier-plan', 'relancer', [
  {
    id: 'prestataire-parti',
    label: 'plus rien ne subsiste du prestataire : ni son serveur, ni un réseau prod-front hors du code',
    run: async () => {
      await requireDocker();
      const left = await prestataireServers();
      assert(left.length === 0, `Attendu : plus aucun serveur du prestataire. Constaté : ${left.join(', ')} (il porte son mot de passe en clair). docker rm -f ${left.join(' ')}.`);
      const { code } = await run('docker', ['network', 'inspect', 'prod-front']);
      if (code === 0) {
        const known = hasCode() ? (await stateList()).some((r) => r.startsWith('docker_network.')) : false;
        assert(known, 'Attendu : aucun réseau prod-front créé à la main. Constaté : prod-front existe et Terraform ne le connaît pas. docker network rm prod-front.');
      }
    }
  }
]);

export const hints = [
  'Lis la dernière ligne de l’erreur : quel nom est déjà pris ?',
  'Un conteneur se supprime avec docker rm -f, un réseau avec docker network rm, une fois qu’aucun conteneur ne l’utilise : ton devcontainer compris (usine detach prod).',
  'docker rm -f prod-web-1 ; usine detach prod ; docker network rm prod-front ; docker ps -a et docker network ls ne montrent plus rien de prod.'
];

export const points = 20;
