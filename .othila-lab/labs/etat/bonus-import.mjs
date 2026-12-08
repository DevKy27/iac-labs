import { assert } from '@othila-academy/lab';
import { requireNoChanges, resources } from '../../shared/terraform.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Bonus : importer ce qui existe';
export const explain = 'Quand préférer import à la création d’une ressource neuve ?';
export const instructions = `Facultatif. Un collègue a créé un réseau à la main ; il doit passer sous la gestion de Terraform, sans être recréé.
  docker network create prod-admin
  docker network inspect -f '{{.Id}}' prod-admin
Dans project/infra/envs/prod/, écris la ressource qui le décrit (resource "docker_network" "admin", nommée
prod-admin) et un bloc import qui la relie au réseau existant :
  import {
    to = docker_network.admin
    id = "<l'identifiant affiché par docker network inspect>"
  }
terraform plan annonce « 1 to import » et rien à créer ; terraform apply ; plan suivant : aucun changement.
Puis retire le bloc import (garde la ressource) : après une destruction, il désignerait un réseau disparu, et
usine rebuild échouerait sur « Cannot import non-existent remote object ».

À expliquer (npx lab submit etat bonus-import) : quand préférer import à la création d'une ressource neuve ?`;

export const checks = avecIndice('etat', 'bonus-import', [
  {
    id: 'reseau-importe',
    label: 'le réseau prod-admin est dans le state de prod, et plan n’annonce aucun changement',
    run: async () => {
      const nets = (await resources('prod')).filter((r) => r.type === 'docker_network').map((r) => r.values.name);
      assert(nets.includes('prod-admin'), `Attendu : un docker_network prod-admin dans le state. Constaté : ${nets.join(', ')}.`);
      await requireNoChanges('prod');
    }
  }
]);

export const hints = [
  'La ressource et le bloc import vont ensemble : le bloc dit à quel objet réel la ressource correspond.',
  'resource "docker_network" "admin" { name = "prod-admin" } ; import { to = docker_network.admin, id = "…" } avec l’identifiant de docker network inspect.',
  'id=$(docker network inspect -f "{{.Id}}" prod-admin) ; dans un fichier admin.tf : la ressource, puis import { to = docker_network.admin ; id = "<id>" } ; terraform apply : 1 imported.'
];

export const points = 10;
