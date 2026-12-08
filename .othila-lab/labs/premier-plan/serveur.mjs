import { assert } from '@othila-academy/lab';
import { containersIn, envPath, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { requireRunning, sshHostname, waitingPage } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Décrire le serveur';
export const explain = "Après apply, pourquoi un second terraform plan n'annonce-t-il rien à faire ?";
export const instructions = `Décris dans ${envPath()} (un fichier par sujet, par exemple reseau.tf et serveur.tf) ce que faisait le
prestataire :
  - un réseau Docker : resource "docker_network" "front", nommé prod-front ;
  - l'image des serveurs : resource "docker_image" "server", de nom
      ghcr.io/othila-academy/iac-labs-server:1.0.0@sha256:7939cb3e270debb4f04683e61498e5e496aed759cc15b2b5cdee444551c7eac3
    avec keep_locally = true (destroy ne supprime pas l'image : elle ne se retélécharge pas) ;
  - le serveur : resource "docker_container" "web", nommé prod-web-1, avec hostname = "prod-web-1",
    image = docker_image.server.image_id, et un bloc networks_advanced qui le relie au réseau
    (name = docker_network.front.name : une référence, pas un nom recopié).
Puis :
  terraform plan        lis-le : combien de ressources à créer ? Le symbole + veut dire « créer »
  terraform apply       il réaffiche le plan et attend « yes »
  terraform plan -detailed-exitcode ; echo \$?     0 : la réalité correspond au code
  usine attach ; curl http://prod-web-1:8080/ ; ssh -i ~/.ssh/usine_lab deploy@prod-web-1 hostname
Commite project/ (jamais le state : il est ignoré).

À expliquer (npx lab submit premier-plan serveur) : après apply, pourquoi un second terraform plan n'annonce-t-il rien à faire ?`;

export const checks = avecIndice('premier-plan', 'serveur', [
  {
    id: 'serveur-dans-le-code',
    label: 'prod-web-1 et son réseau sont décrits dans le code et connus du state',
    run: async () => {
      const list = await resources();
      assert(containersIn(list).includes('prod-web-1'), `Attendu : un docker_container nommé prod-web-1 dans le state. Constaté : ${containersIn(list).join(', ') || 'aucun conteneur'}. terraform apply dans ${envPath()}.`);
      assert(list.some((r) => r.type === 'docker_network'), 'Attendu : un docker_network dans le state. Constaté : aucun.');
    }
  },
  {
    id: 'serveur-repond',
    label: "prod-web-1 répond par sa page d'attente et en SSH",
    run: async () => {
      assert(containersIn(await resources()).includes('prod-web-1'), "Attendu : prod-web-1 créé par Terraform. Constaté : absent du state (un serveur posé à la main ne compte pas). terraform apply.");
      await requireRunning('prod-web-1');
      await waitingPage('prod-web-1');
      await sshHostname('prod-web-1');
    }
  },
  {
    id: 'plan-sans-ecart',
    label: "terraform plan n'annonce aucun changement : la réalité correspond au code",
    run: async () => requireNoChanges()
  }
]);

export const hints = [
  'Trois ressources : docker_network, docker_image, docker_container. Le conteneur fait référence aux deux autres.',
  'Dans le conteneur : name, hostname, image = docker_image.server.image_id, et networks_advanced { name = docker_network.front.name }.',
  'resource "docker_network" "front" { name = "prod-front" } ; resource "docker_image" "server" { name = "<image de la consigne>", keep_locally = true } ; resource "docker_container" "web" { name = "prod-web-1", hostname = "prod-web-1", image = docker_image.server.image_id, networks_advanced { name = docker_network.front.name } }.'
];

export const points = 60;
