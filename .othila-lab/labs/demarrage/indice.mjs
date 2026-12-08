import { assert } from '@othila-academy/lab';
import { requireRunning, waitingPage } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Ouvrir un indice';
export const explain = 'Un indice coûte des points. Quand vaut-il mieux l’ouvrir que chercher seul, ou appeler le formateur ?';
export const instructions = `Dernière étape, sans enjeu : apprendre le geste qui débloque. Chaque étape notée a trois indices (une piste,
une méthode, presque la solution). Chacun coûte une part des points de l'étape, annoncée avant de l'ouvrir.
Les messages d'échec des checks se terminent tous par la commande qui les ouvre.

Ta mission : la page d'attente de prod-web-1 doit afficher un message d'accueil de ton équipe. Le serveur sait
le faire, mais où le déposer ? Ouvre l'indice, c'est fait pour (ici, il coûte au plus un demi-point) :
  npx lab hint demarrage indice
Puis vérifie : curl http://prod-web-1:8080/

À expliquer (npx lab submit demarrage indice) : un indice coûte des points. Quand vaut-il mieux l'ouvrir que chercher seul, ou appeler le formateur ?`;

export const checks = avecIndice('demarrage', 'indice', [
  {
    id: 'banniere',
    label: "la page d'attente de prod-web-1 affiche un message d'accueil",
    run: async () => {
      await requireRunning('prod-web-1', 'infra/legacy/provision.sh');
      const body = await waitingPage('prod-web-1');
      const extra = body.split('\n').slice(1).join('').trim();
      assert(extra.length > 0, "Attendu : un message sous la première ligne de la page d'attente. Constaté : la page seule.");
    }
  }
]);

export const hints = [
  "La page d'attente affiche le fichier /etc/reservations/banniere.txt du serveur, s'il existe.",
  'Connecte-toi en SSH en deploy : il est propriétaire de /etc/reservations/. Écris le fichier avec echo et une redirection.',
  'ssh -i ~/.ssh/usine_lab deploy@prod-web-1 "echo \'Équipe exploitation de Valmorin\' > /etc/reservations/banniere.txt"'
];

export const points = 1;
