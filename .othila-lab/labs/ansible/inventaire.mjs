import { assert } from '@othila-academy/lab';
import { handWrittenHosts, hostsOf, inventory } from '../../shared/ansible.mjs';
import { run } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const ENVS = ['dev', 'test', 'prod'];

// Les serveurs web qui tournent, environnement par environnement (étiquette env posée par le module).
async function runningWeb() {
  const out = {};
  for (const env of ENVS) {
    const { stdout } = await run('docker', ['ps', '--format', '{{.Names}}', '--filter', `label=env=${env}`, '--filter', `name=^${env}-web-`]);
    out[env] = stdout.split('\n').filter(Boolean).sort();
  }
  return out;
}

export const title = 'Un inventaire tiré de Terraform';
export const explain = 'Pourquoi l’inventaire ne doit-il contenir aucune adresse écrite à la main ?';
export const instructions = `Le répartiteur de dev répond. Mais que servent les serveurs derrière lui ?
  usine attach ; curl -s http://dev-lb/
Copie le squelette fourni, puis regarde ce que Terraform sait des serveurs :
  cp -r .othila-lab/labs/ansible/squelette project/ansible
  cd project/ansible
  export ANSIBLE_CONFIG=$PWD/ansible.cfg
  ./inventory/terraform.sh --list | jq
  ansible-inventory --graph
Le script crée un groupe par environnement. Complète inventory/groupes.yml : le groupe web a pour enfants dev, test
et prod. Relance ansible-inventory --graph : web contient les quatre serveurs. Exemple d'un groupe voisin :
  exploitation:
    children:
      prod:
Puis commite project/ansible/.

À expliquer (npx lab submit ansible inventaire) : pourquoi l'inventaire ne doit-il contenir aucune adresse écrite à la main ?`;

export const prediction = {
  promptId: 'iac-ansible-serveurs-nus',
  question: 'Terraform a créé dev-web-1 et dev-lb répond. Que sert dev-lb ?',
  choices: ['l’application de réservation', 'une page d’attente : le serveur est nu', 'une erreur 502 : rien n’écoute derrière'],
  expected: 'une page d’attente : le serveur est nu'
};

export const checks = avecIndice('ansible', 'inventaire', [
  {
    id: 'inventaire-trois-envs',
    label: 'l’inventaire a un groupe par environnement, avec ses serveurs, et le groupe web les contient tous',
    run: async () => {
      const inv = await inventory();
      const web = hostsOf(inv, 'web');
      const live = await runningWeb();
      for (const env of ENVS) {
        const hosts = hostsOf(inv, env);
        assert(
          JSON.stringify(hosts) === JSON.stringify(live[env]),
          `Attendu : le groupe ${env} = ${live[env].join(', ') || '(aucun serveur ne tourne : usine rebuild)'}. Constaté : ${hosts.join(', ') || 'vide ou absent'}. ./inventory/terraform.sh --list | jq montre ce que Terraform donne.`
        );
      }
      const missing = ENVS.flatMap((env) => live[env]).filter((h) => !web.includes(h));
      assert(missing.length === 0, `Attendu : le groupe web contient dev, test et prod. Constaté : il lui manque ${missing.join(', ')}. Complète inventory/groupes.yml (children:).`);
    }
  },
  {
    id: 'aucune-adresse-ecrite',
    label: 'aucun serveur n’est écrit à la main : les fichiers d’inventaire (hors scripts) ne nomment aucune machine',
    run: async () => {
      const hosts = await handWrittenHosts();
      assert(hosts.length === 0, `Attendu : aucune machine dans les fichiers d'inventaire écrits à la main. Constaté : ${hosts.join(', ')}. Les serveurs viennent de terraform.sh ; groupes.yml ne cite que des groupes.`);
    }
  }
]);

export const hints = [
  'Que montre ./inventory/terraform.sh --list | jq : quels groupes, quelles machines ? Que manque-t-il pour avoir un groupe web ?',
  'Dans un inventaire YAML, un groupe en contient d’autres par children:, un groupe par ligne, chacun suivi de deux-points. L’indentation compte : deux espaces par niveau.',
  'inventory/groupes.yml : « web: », puis « children: » indenté de deux espaces, puis « dev: », « test: » et « prod: » indentés de quatre. ansible-inventory --graph pour vérifier.'
];

export const points = 40;
