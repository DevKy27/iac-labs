import { assert } from '@othila-academy/lab';
import { dockerExec } from '../../shared/docker.mjs';
import { containersIn, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const PROBE = "import socket,sys; socket.create_connection((sys.argv[1], 5432), timeout=3)";

export const title = 'Promouvoir un changement';
export const explain = 'Pourquoi appliquer le changement en dev, puis en test, avant la production ?';
export const instructions = `L'exploitation veut lire l'environnement de chaque serveur : docker ps --filter label=env=dev. Ajoute au
serveur web du module une étiquette :
  labels {
    label = "env"
    value = var.env
  }
Un seul changement de code, trois environnements. Promeus-le, dans l'ordre :
  terraform -chdir=project/infra/envs/dev plan       lis-le : -/+ veut dire que le serveur est recréé
  terraform -chdir=project/infra/envs/dev apply
  … puis test, puis prod. En prod, le plan dit aussi qu'il y aura une coupure : c'est pour ça qu'on y va en dernier.
  docker ps --filter label=env=prod --format '{{.Names}}'
Puis vérifie que les environnements ne se voient pas : un serveur de dev joint sa base, pas celle de prod.
  docker exec dev-web-1 python3 -c "import socket; socket.create_connection(('dev-db', 5432), 3); print('ok')"
  docker exec dev-web-1 python3 -c "import socket; socket.create_connection(('prod-db', 5432), 3)"     échoue

À expliquer (npx lab submit environnements promotion) : pourquoi appliquer le changement en dev, puis en test, avant la production ?`;

export const checks = avecIndice('environnements', 'promotion', [
  {
    id: 'etiquette-env',
    label: 'chaque serveur web de dev, test et prod porte l’étiquette env = son environnement, et plan est à 0 partout',
    run: async () => {
      for (const env of ['dev', 'test', 'prod']) {
        for (const name of containersIn(await resources(env)).filter((n) => n.startsWith(`${env}-web-`))) {
          const info = await requireRunning(name, `terraform -chdir=project/infra/envs/${env} apply`);
          const label = info.Config?.Labels?.env;
          assert(label === env, `Attendu : ${name} étiqueté env=${env}. Constaté : ${label ? `env=${label}` : 'aucune étiquette env'}. Le changement a-t-il été appliqué en ${env} ?`);
        }
        await requireNoChanges(env);
      }
    }
  },
  {
    id: 'dev-isole-de-prod',
    label: 'dev-web-1 joint dev-db, mais pas prod-db',
    run: async () => {
      await requireRunning('dev-web-1');
      await requireRunning('prod-db');
      const own = await dockerExec('dev-web-1', ['python3', '-c', PROBE, 'dev-db']);
      assert(own.code === 0, 'Attendu : dev-db joignable depuis dev-web-1. Constaté : refusé. dev-web-1 est-il sur dev-back ?');
      const other = await dockerExec('dev-web-1', ['python3', '-c', PROBE, 'prod-db']);
      assert(other.code !== 0, 'Attendu : prod-db injoignable depuis dev-web-1. Constaté : la base de prod répond. Les réseaux de dev portent-ils bien le préfixe dev ?');
    }
  }
]);

export const hints = [
  'Le changement s’écrit une fois, dans le module. Chaque environnement le reçoit à son apply.',
  'Le bloc labels va dans resource "docker_container" "web" du module ; puis apply en dev, en test, en prod.',
  'Dans modules/plateforme/serveur.tf : labels { label = "env", value = var.env } ; puis terraform -chdir=project/infra/envs/<env> apply pour dev, test, prod.'
];

export const points = 30;
