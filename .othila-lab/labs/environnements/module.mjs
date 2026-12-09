import { assert } from '@othila-academy/lab';
import { get, seen } from '../../shared/http.mjs';
import { envPath, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { requirePgBackend } from '../../shared/state.mjs';
import { attach, requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'La production devient un module';
export const explain = 'Sans les blocs moved, qu’aurait annoncé le plan, et pourquoi est-ce grave en production ?';
export const instructions = `1. L'expérience de la copie (plan seulement, jamais apply) :
  cp -r ${envPath()} project/infra/envs/test
  terraform -chdir=project/infra/envs/test plan        que dit-il ? Pourquoi ?
  Change schema_name en "test" dans la copie, puis : terraform -chdir=project/infra/envs/test init -reconfigure
  et plan de nouveau. Les noms, le port : tout dit encore prod. Supprime la copie : rm -rf project/infra/envs/test
2. Le module. Crée project/infra/modules/plateforme/ et déplaces-y reseau.tf, serveur.tf, base.tf,
   repartiteur.tf (git mv). Dans le module :
  - variables.tf : env (string), web_count (number), lb_port (number), db_password (string, sensitive),
    server_image (string, la valeur par défaut d'aujourd'hui) ;
  - chaque nom écrit "prod-…" devient "\${var.env}-…" ; le port 18080 devient var.lb_port ;
  - versions.tf : le seul bloc terraform { required_providers { docker … } } (pas de provider, pas de backend) ;
  - outputs.tf : la sortie servers (déplacée depuis prod), et une sortie lb si tu veux.
   Dans ${envPath()} : versions.tf (provider et backend) reste ; main.tf appelle le module
     module "plateforme" { source = "../../modules/plateforme", env = "prod", web_count = var.web_count,
                           lb_port = var.lb_port, db_password = var.db_password }
   variables.tf déclare web_count, lb_port et db_password ; terraform.tfvars ajoute lb_port = 18080 ;
   outputs.tf : output "servers" { value = module.plateforme.servers }.
3. Chaque ressource change d'adresse : docker_container.web devient module.plateforme.docker_container.web. Sans
   rien dire, Terraform détruirait la production pour la recréer. Copie les blocs moved fournis :
  cp .othila-lab/labs/environnements/deplacements.tf ${envPath()}
  terraform -chdir=${envPath()} init ; puis plan : que des « has moved », 0 to add, 0 to destroy. Puis apply.

À expliquer (npx lab submit environnements module) : sans les blocs moved, qu'aurait annoncé le plan, et pourquoi est-ce grave en production ?`;

export const prediction = {
  promptId: 'iac-environnements-copie',
  question: 'Tu copies envs/prod en envs/test, puis terraform init et plan dans la copie. Que dit le plan ?',
  choices: ['il crée un second environnement complet', 'aucun changement : la copie pilote la production', 'une erreur : les noms sont déjà pris'],
  expected: 'aucun changement : la copie pilote la production'
};

export const checks = avecIndice('environnements', 'module', [
  {
    id: 'prod-dans-le-module',
    label: 'la plateforme de prod (serveurs, base, répartiteur, réseaux, volume) est dans le module plateforme (module.plateforme.…)',
    run: async () => {
      requirePgBackend('prod');
      const list = await resources('prod');
      // La plateforme (serveurs, base, répartiteur, réseaux front et back, volume) ; un réseau importé au bonus du
      // lab etat peut rester à la racine.
      const platform = /^prod-(web-\d+|db|lb|front|back|db-data)$/;
      const root = list.filter((r) => !r.address.startsWith('module.') && platform.test(r.values?.name ?? '')).map((r) => r.address);
      assert(root.length === 0, `Attendu : la plateforme de prod tout entière dans le module. Constaté : encore à la racine : ${root.join(', ')}. As-tu copié deplacements.tf et appliqué ?`);
      const inModule = list.filter((r) => r.address.startsWith('module.plateforme.'));
      assert(inModule.some((r) => r.type === 'docker_container' && r.values.name === 'prod-db'), `Attendu : module.plateforme.docker_container.db, nommé prod-db. Constaté : ${list.map((r) => r.address).join(', ') || 'state vide'}. Le module s’appelle-t-il plateforme ?`);
    }
  },
  {
    id: 'prod-sert-toujours',
    label: 'prod-lb fait toujours alterner les deux serveurs de prod, sur 127.0.0.1:18080',
    passesOnStart: true,
    run: async () => {
      const info = await requireRunning('prod-lb');
      const bind = (info.NetworkSettings?.Ports?.['80/tcp'] ?? []).map((p) => p.HostIp + ':' + p.HostPort);
      assert(bind.includes('127.0.0.1:18080'), `Attendu : prod-lb publié sur 127.0.0.1:18080. Constaté : ${bind.join(', ') || 'aucun port'}. lb_port = 18080 dans le terraform.tfvars de prod ?`);
      await attach();
      const names = new Set();
      let last;
      for (let i = 0; i < 6; i += 1) {
        last = await get('http://prod-lb/');
        if (last.ok) names.add(last.body.split(' ')[0]);
      }
      assert(names.size >= 2, `Attendu : prod-web-1 et prod-web-2 derrière prod-lb. Constaté : ${names.size ? [...names].join(', ') : seen(last)}.`);
    }
  },
  {
    id: 'plan-sans-ecart-module',
    label: "terraform plan n'annonce aucun changement en prod",
    passesOnStart: true,
    run: async () => requireNoChanges('prod')
  }
]);

export const hints = [
  'Tout ce qui est propre à prod sort du module et devient une variable : le nom de l’environnement, le nombre de serveurs, le port, le mot de passe.',
  'Le module ne configure ni provider ni backend : c’est le rôle du dossier racine (envs/prod). Les blocs moved fournis relient les anciennes adresses aux nouvelles.',
  'git mv des quatre fichiers vers modules/plateforme/ ; "prod-…" → "${var.env}-…", 18080 → var.lb_port ; envs/prod/main.tf : module "plateforme" { source = "../../modules/plateforme", … } ; cp deplacements.tf ; terraform init ; apply.'
];

export const points = 60;
