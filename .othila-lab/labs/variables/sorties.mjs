import { assert } from '@othila-academy/lab';
import { inspect } from '../../shared/docker.mjs';
import { containersIn, outputs, resources } from '../../shared/terraform.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Exposer les serveurs';
export const explain = 'À qui servent les sorties, puisque terraform state show donne déjà tout ?';
export const instructions = `Dans outputs.tf, une sortie "servers" : une map qui associe à chaque nom de serveur son adresse IP.
Chaque conteneur expose ses adresses dans l'attribut network_data (une liste, une entrée par réseau) :
  output "servers" {
    description = "…"
    value       = { for name, c in docker_container.web : name => c.network_data[0].ip_address }
  }
terraform apply (aucune ressource ne change : seules les sorties sont écrites), puis :
  terraform output
  terraform output -json servers | jq

À expliquer (npx lab submit variables sorties) : à qui servent les sorties, puisque terraform state show donne déjà tout ?`;

export const checks = avecIndice('variables', 'sorties', [
  {
    id: 'sortie-servers',
    label: 'la sortie servers associe à chaque serveur du state son adresse IP réelle',
    run: async () => {
      const out = await outputs();
      const value = out.servers?.value;
      assert(value && typeof value === 'object' && !Array.isArray(value), `Attendu : une sortie servers, une map nom → adresse. Constaté : ${out.servers ? JSON.stringify(value).slice(0, 120) : 'aucune sortie servers'}. terraform apply écrit les sorties.`);
      const names = containersIn(await resources()).filter((n) => /^prod-web-/.test(n)).sort();
      assert(JSON.stringify(Object.keys(value).sort()) === JSON.stringify(names), `Attendu : les clés ${names.join(', ')}. Constaté : ${Object.keys(value).sort().join(', ') || 'aucune'}.`);
      for (const name of names) {
        const ips = Object.values((await inspect(name))?.NetworkSettings?.Networks ?? {}).map((n) => n.IPAddress);
        assert(ips.includes(value[name]), `Attendu : pour ${name}, une de ses adresses réelles (${ips.join(', ')}). Constaté : ${value[name]}.`);
      }
    }
  }
]);

export const hints = [
  'Une sortie est un bloc output avec une value. Ici, une map construite à partir des conteneurs créés par for_each.',
  'Une expression for sur docker_container.web (une map, une entrée par clé) : { for name, c in … : name => … }. L’adresse est dans c.network_data.',
  'output "servers" { value = { for name, c in docker_container.web : name => c.network_data[0].ip_address } } ; terraform apply ; terraform output -json servers.'
];

export const points = 30;
