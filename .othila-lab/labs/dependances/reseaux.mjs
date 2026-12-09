import { assert } from '@othila-academy/lab';
import { inspect, requireDocker } from '../../shared/docker.mjs';
import { containersIn, envPath, outputs, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { networksOf } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Deux réseaux';
export const explain = 'Que change internal = true pour un réseau Docker, et quel est son équivalent sur un cloud ?';
export const instructions = `Dans ${envPath()} :
  - un second réseau : resource "docker_network" "back", nommé prod-back, avec internal = true (aucune sortie
    vers l'extérieur) ;
  - chaque serveur web est relié aux deux réseaux : un second bloc networks_advanced, vers back.
terraform plan : qu'arrive-t-il aux serveurs ? Puis terraform apply, et terraform output servers : chaque adresse
doit rester celle du serveur sur prod-front.
  docker inspect prod-web-1 --format '{{json .NetworkSettings.Networks}}' | jq 'keys'

À expliquer (npx lab submit dependances reseaux) : que change internal = true pour un réseau Docker, et quel est son équivalent sur un cloud ?`;

export const prediction = {
  promptId: 'iac-dependances-base-front',
  question: 'Une base reliée au seul réseau back : un conteneur posé sur front peut-il la joindre ?',
  choices: ['oui, tout est sur la même machine', 'non, ils ne partagent aucun réseau'],
  expected: 'non, ils ne partagent aucun réseau'
};

export const checks = avecIndice('dependances', 'reseaux', [
  {
    id: 'back-interne',
    label: 'le réseau prod-back existe, interne, et le state le connaît',
    run: async () => {
      await requireDocker();
      const nets = (await resources()).filter((r) => r.type === 'docker_network').map((r) => r.values);
      const back = nets.find((n) => n.name === 'prod-back');
      assert(back, `Attendu : un docker_network nommé prod-back dans le state. Constaté : ${nets.map((n) => n.name).join(', ') || 'aucun réseau'}.`);
      assert(back.internal === true, 'Attendu : prod-back interne (internal = true). Constaté : non interne.');
    }
  },
  {
    id: 'web-sur-deux-reseaux',
    label: 'chaque serveur web est relié à prod-front et à prod-back',
    run: async () => {
      const names = containersIn(await resources()).filter((n) => /^prod-web-/.test(n));
      assert(names.length >= 2, `Attendu : au moins deux serveurs web. Constaté : ${names.length}.`);
      for (const name of names) {
        const nets = networksOf(await inspect(name));
        assert(nets.includes('prod-front') && nets.includes('prod-back'), `Attendu : ${name} sur prod-front et prod-back. Constaté : ${nets.join(', ') || 'aucun réseau'}.`);
      }
    }
  },
  {
    id: 'sortie-sur-front',
    label: 'la sortie servers donne toujours l’adresse de chaque serveur sur prod-front',
    passesOnStart: true,
    run: async () => {
      const value = (await outputs()).servers?.value ?? {};
      for (const name of containersIn(await resources()).filter((n) => /^prod-web-/.test(n))) {
        const ip = (await inspect(name))?.NetworkSettings?.Networks?.['prod-front']?.IPAddress;
        assert(ip && value[name] === ip, `Attendu : pour ${name}, son adresse sur prod-front (${ip ?? 'aucune'}). Constaté : ${value[name] ?? 'absent de la sortie'}. network_data a maintenant deux entrées : la sortie doit filtrer celle du réseau front (lab variables, étape sorties).`);
      }
    }
  },
  {
    id: 'plan-sans-ecart-reseaux',
    label: "terraform plan n'annonce aucun changement",
    passesOnStart: true,
    run: async () => requireNoChanges()
  }
]);

export const hints = [
  'Un réseau de plus, et un bloc de plus dans chaque serveur web.',
  'resource "docker_network" "back" avec internal = true ; dans le conteneur web, un second networks_advanced { name = docker_network.back.name }.',
  'resource "docker_network" "back" { name = "prod-back", internal = true } ; dans docker_container.web : networks_advanced { name = docker_network.front.name } puis networks_advanced { name = docker_network.back.name }.'
];

export const points = 30;
