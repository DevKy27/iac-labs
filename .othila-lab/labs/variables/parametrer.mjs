import { assert } from '@othila-academy/lab';
import { containersIn, envPath, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { requireRunning, waitingPage } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Paramétrer le nombre de serveurs';
export const explain = 'Pourquoi le passage à for_each fait-il détruire puis recréer prod-web-1, alors que rien n’a changé pour lui ?';
export const instructions = `Dans ${envPath()} :
  - variables.tf : variable "web_count" (type number, une description, valeur par défaut 1) ; variable
    "server_image" (type string, une description, valeur par défaut : l'image de serveur actuelle) ;
  - un local, web_names : la liste des noms, de prod-web-1 à prod-web-<web_count>
      locals { web_names = [for i in range(var.web_count) : "prod-web-\${i + 1}"] }
  - le conteneur "web" devient un ensemble : for_each = toset(local.web_names), name = each.key,
    hostname = each.key ; l'image vient de var.server_image ;
  - terraform.tfvars : web_count = 2.
Puis terraform plan : lis-le avant d'appliquer. prod-web-1 change d'adresse dans le code (docker_container.web
devient docker_container.web["prod-web-1"]) : Terraform le détruit et le recrée. Puis terraform apply.
S'il échoue sur « Conflict. The container name "/prod-web-1" is already in use » : pour Terraform, l'ancien et le
nouveau prod-web-1 sont deux objets sans lien, il les traite en même temps, et le nouveau arrive avant le départ
de l'ancien. Relance terraform apply : l'ancien est parti, le nouveau se crée.

À expliquer (npx lab submit variables parametrer) : pourquoi le passage à for_each fait-il détruire puis recréer prod-web-1, alors que rien n'a changé pour lui ?`;

export const prediction = {
  promptId: 'iac-variables-second-serveur',
  question: 'Avec le code du lab premier-plan, que faut-il faire pour un second serveur ?',
  choices: ['recopier le bloc docker_container et changer le nom', 'changer un nombre', 'relancer terraform apply'],
  expected: 'recopier le bloc docker_container et changer le nom'
};

export const checks = avecIndice('variables', 'parametrer', [
  {
    id: 'deux-serveurs',
    label: "prod-web-1 et prod-web-2 sont dans le state et répondent par leur page d'attente",
    run: async () => {
      const names = containersIn(await resources());
      for (const name of ['prod-web-1', 'prod-web-2']) {
        assert(names.includes(name), `Attendu : ${name} dans le state. Constaté : ${names.join(', ') || 'aucun conteneur'}. web_count = 2 dans terraform.tfvars, puis terraform apply.`);
        await requireRunning(name);
        await waitingPage(name);
      }
    }
  },
  {
    id: 'plan-sans-ecart',
    label: "terraform plan n'annonce aucun changement",
    passesOnStart: true,
    run: async () => requireNoChanges()
  }
]);

export const hints = [
  'Trois morceaux : la variable (combien), le local (quels noms), le for_each (un conteneur par nom).',
  'for_each prend un ensemble : toset(local.web_names). Dans le bloc, each.key est le nom courant ; terraform.tfvars donne web_count = 2.',
  'variable "web_count" { type = number, default = 1 } ; locals { web_names = [for i in range(var.web_count) : "prod-web-${i + 1}"] } ; resource "docker_container" "web" { for_each = toset(local.web_names), name = each.key, hostname = each.key, … }.'
];

export const points = 50;
