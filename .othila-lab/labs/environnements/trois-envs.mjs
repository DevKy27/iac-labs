import { assert } from '@othila-academy/lab';
import { get, seen } from '../../shared/http.mjs';
import { containersIn, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { modulesOf, requirePgBackend, requireStateDb, storedContainers, storedState } from '../../shared/state.mjs';
import { attach, requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const ENVS = { dev: { port: 18081, web: 1 }, test: { port: 18082, web: 1 }, prod: { port: 18080, web: 2 } };

export const title = 'Dev, test, prod';
export const explain = 'Qu’est-ce qui, dans tes trois dossiers, empêche un apply en dev de toucher à la production ?';
export const instructions = `Crée project/infra/envs/dev/ et project/infra/envs/test/, sur le modèle de prod :
  versions.tf         le provider, et backend "pg" { schema_name = "dev" } (ou "test")
  main.tf             module "plateforme" { source = "../../modules/plateforme", env = "dev", … }
  variables.tf        web_count, lb_port, db_password
  outputs.tf          servers
  terraform.tfvars    dev : web_count = 1, lb_port = 18081, db_password = "lab-dev-password"
                      test : web_count = 1, lb_port = 18082, db_password = "lab-test-password"
Pas de deplacements.tf : dev et test n'ont jamais existé hors du module. Puis, dans chacun :
  terraform init ; terraform apply
  usine attach ; curl -s http://dev-lb/ ; curl -s http://test-lb/
Et les trois states, côte à côte :
  psql "$PG_CONN_STR" -c "select table_schema from information_schema.tables where table_name = 'states'"

À expliquer (npx lab submit environnements trois-envs) : qu'est-ce qui, dans tes trois dossiers, empêche un apply en dev de toucher à la production ?`;

export const checks = avecIndice('environnements', 'trois-envs', [
  {
    id: 'trois-repartiteurs',
    label: 'dev-lb, test-lb et prod-lb répondent, publiés sur 127.0.0.1:18081, 18082 et 18080',
    run: async () => {
      await attach();
      for (const [env, { port }] of Object.entries(ENVS)) {
        const info = await requireRunning(`${env}-lb`, `terraform -chdir=project/infra/envs/${env} apply`);
        const bind = (info.NetworkSettings?.Ports?.['80/tcp'] ?? []).map((p) => p.HostIp + ':' + p.HostPort);
        assert(bind.includes(`127.0.0.1:${port}`), `Attendu : ${env}-lb publié sur 127.0.0.1:${port}. Constaté : ${bind.join(', ') || 'aucun port'}.`);
        const r = await get(`http://${env}-lb/`);
        assert(r.ok && r.body.startsWith(`${env}-web-`), `Attendu : ${env}-lb sert un serveur ${env}-web-N. Constaté : ${r.ok ? r.body.slice(0, 80) : seen(r)}. usine attach, puis relance.`);
      }
    }
  },
  {
    id: 'meme-module',
    label: 'dev, test et prod appellent le même module, project/infra/modules/plateforme, à la taille voulue',
    run: async () => {
      for (const [env, { web }] of Object.entries(ENVS)) {
        const dirs = modulesOf(env).map((m) => m.dir);
        assert(dirs.includes('project/infra/modules/plateforme'), `Attendu : ${env} appelle project/infra/modules/plateforme. Constaté : ${dirs.join(', ') || 'aucun module (terraform init fait ?)'}.`);
        const webs = containersIn(await resources(env)).filter((n) => n.startsWith(`${env}-web-`));
        assert(webs.length === web, `Attendu : ${web} serveur(s) web en ${env}. Constaté : ${webs.length} (${webs.join(', ')}).`);
      }
    }
  },
  {
    id: 'trois-states',
    label: 'trois states distincts dans tfstate-db (schémas dev, test, prod), chacun ne décrit que son environnement',
    run: async () => {
      await requireStateDb();
      for (const env of Object.keys(ENVS)) {
        requirePgBackend(env);
        const names = storedContainers(await storedState(env));
        assert(names.includes(`${env}-lb`), `Attendu : le schéma ${env} de tfstate-db décrit ${env}-lb. Constaté : ${names.join(', ') || 'aucun state'}. schema_name = "${env}" ?`);
        const others = names.filter((n) => !n.startsWith(`${env}-`));
        assert(others.length === 0, `Attendu : le state de ${env} ne décrit que ${env}. Constaté : il décrit aussi ${others.join(', ')}.`);
      }
    }
  },
  {
    id: 'plan-sans-ecart-envs',
    label: "terraform plan n'annonce aucun changement, en dev, en test et en prod",
    run: async () => {
      for (const env of Object.keys(ENVS)) await requireNoChanges(env);
    }
  }
]);

export const hints = [
  'Un dossier racine par environnement, trois fichiers courts et un tfvars : c’est tout. Ce qui les distingue : env, le port, le schéma du backend.',
  'envs/dev/versions.tf : provider docker + backend "pg" { schema_name = "dev" } ; envs/dev/main.tf : le même bloc module que prod, env = "dev".',
  'cp project/infra/envs/prod/{versions,main,variables,outputs}.tf project/infra/envs/dev/ ; remplace prod par dev dans versions.tf et main.tf ; terraform.tfvars : web_count = 1, lb_port = 18081, db_password = "lab-dev-password" ; init ; apply. Idem test.'
];

export const points = 50;
