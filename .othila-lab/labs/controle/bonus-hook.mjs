import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { ROOT, run, tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Bonus : vérifier avant chaque commit';
export const explain = 'Pourquoi le crochet ne suffit-il pas, et qu’apportera le pipeline du module CI/CD ?';
export const instructions = `Facultatif. Git lance .git/hooks/pre-commit avant chaque commit ; s'il échoue, le commit est refusé. Écris-le :
  #!/usr/bin/env bash
  exec scripts/usine verify
puis chmod +x .git/hooks/pre-commit. Essaie : un fichier .tf mal indenté, git commit : refusé.
Pour aller plus loin, sans erreur ni avertissement de TFLint :
  tflint --chdir=project/infra/modules/plateforme --config=$PWD/project/.tflint.hcl

À expliquer (npx lab submit controle bonus-hook) : pourquoi le crochet ne suffit-il pas, et qu'apportera le pipeline du module CI/CD ?`;

export const checks = avecIndice('controle', 'bonus-hook', [
  {
    id: 'crochet-pre-commit',
    label: 'un crochet pre-commit exécutable existe, et il passe sur ton projet',
    run: async () => {
      const { stdout } = await run('git', ['rev-parse', '--git-path', 'hooks/pre-commit']);
      const hook = path.resolve(ROOT, stdout.trim());
      assert(existsSync(hook) && statSync(hook).mode & 0o111, `Attendu : ${stdout.trim()} exécutable. Constaté : ${existsSync(hook) ? 'non exécutable (chmod +x)' : 'absent'}.`);
      const r = await run(hook, [], { timeout: 600000 });
      assert(r.code === 0, `Attendu : le crochet passe. Constaté : ${tail(r.stdout + r.stderr, 4)}`);
    }
  }
]);

export const hints = [
  'Un crochet Git est un simple script, au bon endroit, exécutable.',
  '.git/hooks/pre-commit : #!/usr/bin/env bash puis exec scripts/usine verify ; chmod +x.',
  'printf "#!/usr/bin/env bash\\nexec scripts/usine verify\\n" > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit'
];

export const points = 10;
