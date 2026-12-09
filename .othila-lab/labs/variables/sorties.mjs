import { assert } from '@othila-academy/lab';
import { inspect } from '../../shared/docker.mjs';
import { containersIn, outputs, resources } from '../../shared/terraform.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Exposer les serveurs';
export const explain = 'À qui servent les sorties, puisque terraform state show donne déjà tout ?';
export const instructions = `Dans outputs.tf, une sortie "servers" : une map qui associe à chaque nom de serveur son adresse IP sur prod-front,
le réseau que joignent le devcontainer et, au J3, Ansible. Chaque conteneur expose ses adresses dans l'attribut
network_data : une liste, une entrée par réseau (au lab dependances, les serveurs en auront deux). On y garde
l'entrée du réseau front ; one() rend l'unique élément d'une liste :
  output "servers" {
    description = "…"
    value = { for name, c in docker_container.web :
      name => one([for n in c.network_data : n.ip_address if n.network_name == docker_network.front.name]) }
  }
terraform apply (aucune ressource ne change : seules les sorties sont écrites), puis :
  terraform output
  terraform output -json servers | jq

À expliquer (npx lab submit variables sorties) : à qui servent les sorties, puisque terraform state show donne déjà tout ?`;

export const checks = avecIndice('variables', 'sorties', [
  {
    id: 'sortie-servers',
    label: 'la sortie servers associe à chaque serveur du state son adresse IP sur prod-front',
    run: async () => {
      const out = await outputs();
      const value = out.servers?.value;
      assert(value && typeof value === 'object' && !Array.isArray(value), `Attendu : une sortie servers, une map nom → adresse. Constaté : ${out.servers ? JSON.stringify(value).slice(0, 120) : 'aucune sortie servers'}. terraform apply écrit les sorties.`);
      const names = containersIn(await resources()).filter((n) => /^prod-web-/.test(n)).sort();
      assert(JSON.stringify(Object.keys(value).sort()) === JSON.stringify(names), `Attendu : les clés ${names.join(', ')}. Constaté : ${Object.keys(value).sort().join(', ') || 'aucune'}.`);
      for (const name of names) {
        const ip = (await inspect(name))?.NetworkSettings?.Networks?.['prod-front']?.IPAddress;
        assert(ip && value[name] === ip, `Attendu : pour ${name}, son adresse sur prod-front (${ip ?? 'aucune'}). Constaté : ${value[name]}. Filtre network_data sur le réseau front.`);
      }
    }
  }
]);

export const hints = [
  'Une sortie est un bloc output avec une value. Ici, une map construite à partir des conteneurs créés par for_each.',
  'Une expression for sur docker_container.web (une map, une entrée par clé) : { for name, c in … : name => … }. L’adresse est dans c.network_data, l’entrée dont network_name est celui du réseau front.',
  'output "servers" { value = { for name, c in docker_container.web : name => one([for n in c.network_data : n.ip_address if n.network_name == docker_network.front.name]) } } ; terraform apply ; terraform output -json servers.'
];

export const points = 30;
