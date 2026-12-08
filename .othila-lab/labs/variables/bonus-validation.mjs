import { assert } from '@othila-academy/lab';
import { plan } from '../../shared/terraform.mjs';
import { tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Bonus : borner le nombre de serveurs';
export const explain = 'Pourquoi refuser une valeur dès le plan, plutôt que laisser apply échouer plus loin ?';
export const instructions = `Facultatif. Zéro serveur, ou cinquante, n'a pas de sens ici. Ajoute à la variable web_count un bloc validation :
entre 1 et 5, avec un message d'erreur en français. Vérifie :
  terraform plan -var web_count=0      refusé, avec ton message
  terraform plan -var web_count=6      refusé
Puis, pour aller plus loin : avec count, que ferait la suppression de prod-web-1 aux suivants ? Avec for_each ?

À expliquer (npx lab submit variables bonus-validation) : pourquoi refuser une valeur dès le plan, plutôt que laisser apply échouer plus loin ?`;

export const checks = avecIndice('variables', 'bonus-validation', [
  {
    id: 'validation-web-count',
    label: 'web_count=0 et web_count=6 sont refusés dès le plan',
    run: async () => {
      for (const n of [0, 6]) {
        const r = await plan('prod', ['-var', `web_count=${n}`]);
        assert(r.code === 1 && /Invalid value for variable/.test(r.stderr), `Attendu : web_count=${n} refusé par une validation. Constaté : ${r.code === 1 ? tail(r.stderr) : r.summary}.`);
      }
    }
  }
]);

export const hints = [
  'Un bloc validation se place dans le bloc variable.',
  'validation { condition = … ; error_message = "…" } : la condition porte sur var.web_count.',
  'validation { condition = var.web_count >= 1 && var.web_count <= 5 ; error_message = "Entre 1 et 5 serveurs web." }'
];

export const points = 10;
