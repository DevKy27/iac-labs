import { assert } from '@othila-academy/lab';
import { get, seen } from '../../shared/http.mjs';
import { containersIn, envPath, requireNoChanges, resources } from '../../shared/terraform.mjs';
import { attach, networksOf, requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Un répartiteur devant les serveurs';
export const explain = 'La configuration du répartiteur cite les serveurs : que se passe-t-il pour lui quand leur liste change ?';
export const instructions = `Le répartiteur est un nginx, sur front seulement. Sa configuration n'est pas écrite à la main : elle est
produite par Terraform à partir de la liste des serveurs, avec le gabarit fourni infra/lb/lb.conf.tftpl
(lis-le), et déposée dans le conteneur par le bloc upload du provider Docker (aucun fichier monté).
Dans ${envPath()} :
  - l'image : resource "docker_image" "nginx", de nom
      nginx:1.30.8-alpine@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3
    avec keep_locally = true ;
  - resource "docker_container" "lb", nommé prod-lb, relié à front seulement, avec :
      ports { internal = 80, external = 18080, ip = "127.0.0.1" }     (jamais 0.0.0.0)
      upload {
        file    = "/etc/nginx/conf.d/default.conf"
        content = templatefile("\${path.module}/../../../../infra/lb/lb.conf.tftpl",
                               { servers = sort(local.web_names) })
      }
terraform apply, puis, plusieurs fois de suite :
  curl -s http://prod-lb/        depuis le devcontainer (usine attach) : les serveurs alternent
Sur ton poste, le navigateur l'ouvre aussi : http://localhost:18080/

À expliquer (npx lab submit dependances repartiteur) : la configuration du répartiteur cite les serveurs : que se passe-t-il pour lui quand leur liste change ?`;

export const checks = avecIndice('dependances', 'repartiteur', [
  {
    id: 'lb-alterne',
    label: 'prod-lb fait alterner les serveurs web (au moins deux noms différents en six requêtes)',
    run: async () => {
      await requireRunning('prod-lb');
      await attach();
      const seenNames = new Set();
      let last;
      for (let i = 0; i < 6; i += 1) {
        last = await get('http://prod-lb/');
        if (last.ok) seenNames.add(last.body.split(' ')[0]);
      }
      assert(seenNames.size >= 2, `Attendu : au moins deux serveurs différents derrière prod-lb. Constaté : ${seenNames.size ? [...seenNames].join(', ') : seen(last)}. La configuration cite-t-elle tous les serveurs ?`);
    }
  },
  {
    id: 'lb-front-localhost',
    label: 'prod-lb est sur prod-front seulement, port 80 publié sur 127.0.0.1:18080',
    run: async () => {
      const info = await requireRunning('prod-lb');
      const nets = networksOf(info);
      assert(nets.length === 1 && nets[0] === 'prod-front', `Attendu : prod-lb sur prod-front seulement. Constaté : ${nets.join(', ')}.`);
      const bind = (info.NetworkSettings?.Ports?.['80/tcp'] ?? []).map((p) => p.HostIp + ':' + p.HostPort);
      assert(bind.length === 1 && bind[0] === '127.0.0.1:18080', `Attendu : le port 80 publié sur 127.0.0.1:18080. Constaté : ${bind.join(', ') || 'aucun port publié'}.`);
      assert(containersIn(await resources()).includes('prod-lb'), 'Attendu : prod-lb dans le state. Constaté : absent.');
    }
  },
  {
    id: 'plan-sans-ecart-lb',
    label: "terraform plan n'annonce aucun changement",
    passesOnStart: true,
    run: async () => requireNoChanges()
  }
]);

export const hints = [
  'Lis infra/lb/lb.conf.tftpl : quelle variable attend-il ? Le bloc upload dépose un contenu dans un fichier du conteneur.',
  'templatefile(chemin, { servers = … }) rend le texte de la configuration ; il va dans upload.content. Le chemin part de path.module.',
  'resource "docker_container" "lb" { name = "prod-lb", image = docker_image.nginx.image_id, networks_advanced { name = docker_network.front.name }, ports { internal = 80, external = 18080, ip = "127.0.0.1" }, upload { file = "/etc/nginx/conf.d/default.conf", content = templatefile(…, { servers = sort(local.web_names) }) } }.'
];

export const points = 60;
