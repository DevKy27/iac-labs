import { assert } from '@othila-academy/lab';
import { get, seen } from '../../shared/http.mjs';
import { containersIn, envPath, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { requirePgBackend } from '../../shared/state.mjs';
import { attach, networksOf, requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Une dérive';
export const explain = 'Pourquoi corriger la dérive par terraform apply, plutôt qu’en relançant à la main ce que Kévin a arrêté ?';
export const instructions = `Lundi matin. Pendant le week-end, quelqu'un a « dépanné » la production à la main, hors du code :
  usine incident derive
Lis son message. Puis, sans rien toucher, demande à Terraform :
  terraform plan          (dans ${envPath()})
Que voit-il ? Que propose-t-il ? Le volume de la base a-t-il été touché ?
Corrige par le code :
  terraform apply
  terraform plan          aucun changement attendu. S'il annonce encore une sortie (l'adresse du serveur
                          redémarré, lue trop tôt), relance terraform apply : il ne fait que l'enregistrer.
Le provider Docker ne voit pas tout : un conteneur ajouté à la main sur un réseau, par exemple, lui échappe. Le
plan ne voit que ce que le provider sait relire.

À expliquer (npx lab submit etat derive) : pourquoi corriger la dérive par terraform apply, plutôt qu'en relançant à la main ce que Kévin a arrêté ?`;

export const prediction = {
  promptId: 'iac-etat-derive',
  question: 'Kévin a arrêté un serveur web et supprimé prod-db. Que propose terraform plan ?',
  choices: ['rien : le state dit que tout existe', 'de redémarrer le serveur et de recréer prod-db', 'de tout recréer'],
  expected: 'de redémarrer le serveur et de recréer prod-db'
};

export const checks = avecIndice('etat', 'derive', [
  {
    id: 'prod-retablie',
    label: 'tout ce que le state de prod décrit tourne, la base sur prod-back seulement, et prod-lb fait alterner les serveurs',
    run: async () => {
      requirePgBackend('prod');
      const names = containersIn(await resources('prod'));
      assert(names.includes('prod-db'), `Attendu : prod-db dans le state de prod. Constaté : ${names.join(', ') || 'aucun conteneur'}.`);
      for (const name of names) await requireRunning(name, 'terraform apply');
      const nets = networksOf(await requireRunning('prod-db'));
      assert(nets.length === 1 && nets[0] === 'prod-back', `Attendu : prod-db sur prod-back seulement. Constaté : ${nets.join(', ')}.`);
      await attach();
      const seenNames = new Set();
      let last;
      for (let i = 0; i < 6; i += 1) {
        last = await get('http://prod-lb/');
        if (last.ok) seenNames.add(last.body.split(' ')[0]);
      }
      assert(seenNames.size >= 2, `Attendu : au moins deux serveurs derrière prod-lb. Constaté : ${seenNames.size ? [...seenNames].join(', ') : seen(last)}. Un serveur est-il encore arrêté ?`);
    }
  },
  {
    id: 'plan-sans-ecart-derive',
    label: "terraform plan n'annonce aucun changement : la réalité est d'accord avec le code",
    passesOnStart: true,
    run: async () => requireNoChanges('prod')
  }
]);

export const hints = [
  'Le plan dit exactement ce qui a dérivé. Tu n’as rien à écrire : le code a déjà raison.',
  'terraform plan montre un serveur à démarrer (~) et prod-db à créer (+) ; terraform apply les remet. Le volume, lui, n’a pas bougé.',
  'usine incident derive ; terraform plan ; terraform apply ; terraform plan (s’il reste un changement de sortie : terraform apply encore une fois).'
];

export const points = 30;
