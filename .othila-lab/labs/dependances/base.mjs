import { assert } from '@othila-academy/lab';
import { dockerExec, inspect, requireDocker } from '../../shared/docker.mjs';
import { run, tail } from '../../shared/run.mjs';
import { attendre } from '../../shared/attendre.mjs';
import { envPath } from '../../shared/terraform.mjs';
import { networksOf, requireRunning } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

// Un client TCP minimal, joué par python3 sur l'image des serveurs : code 0 si le port répond.
const PROBE = "import socket,sys; socket.create_connection((sys.argv[1], 5432), timeout=3)";

export const title = 'Une base isolée';
export const explain = 'Pourquoi la base a-t-elle un volume, alors que les serveurs web n’en ont pas ?';
export const instructions = `Dans ${envPath()} :
  - variable "db_password" (type string, sensitive = true, sans valeur par défaut) ; dans terraform.tfvars :
    db_password = "lab-prod-password"   (identifiant de lab, en clair : c'est la dette du lab, voir la fiche) ;
  - l'image : resource "docker_image" "postgres", de nom
      postgres:18-alpine@sha256:0115267ab5a509022df9319c77be365cef335adb71556c75f60f5360ee247e71
    avec keep_locally = true ;
  - un volume : resource "docker_volume" "db", nommé prod-db-data ;
  - la base : resource "docker_container" "db", nommée prod-db, sur l'image postgres, reliée à back seulement,
    avec env = ["POSTGRES_DB=reservations", "POSTGRES_USER=reservations", "POSTGRES_PASSWORD=\${var.db_password}"]
    et un bloc volumes (volume_name = le volume, container_path = "/var/lib/postgresql"). Aucun bloc ports.
terraform apply, puis vérifie depuis un serveur web, puis depuis un conteneur posé sur front :
  docker exec prod-web-1 python3 -c "import socket; socket.create_connection(('prod-db', 5432), 3); print('ok')"
  docker run --rm --network prod-front --entrypoint python3 \$(docker inspect -f '{{.Image}}' prod-web-1) \\
    -c "import socket; socket.create_connection(('prod-db', 5432), 3)"      doit échouer

À expliquer (npx lab submit dependances base) : pourquoi la base a-t-elle un volume, alors que les serveurs web n'en ont pas ?`;

export const checks = avecIndice('dependances', 'base', [
  {
    id: 'base-isolee',
    label: 'prod-db tourne, reliée au seul réseau prod-back, sans aucun port publié',
    run: async () => {
      const info = await requireRunning('prod-db');
      const nets = networksOf(info);
      assert(nets.length === 1 && nets[0] === 'prod-back', `Attendu : prod-db sur prod-back seulement. Constaté : ${nets.join(', ') || 'aucun réseau'}.`);
      const published = Object.values(info.NetworkSettings?.Ports ?? {}).filter(Boolean).flat();
      assert(published.length === 0, `Attendu : aucun port publié pour la base. Constaté : ${published.map((p) => p.HostIp + ':' + p.HostPort).join(', ')}. Retire le bloc ports.`);
    }
  },
  {
    id: 'base-joignable-du-web',
    label: 'la base répond sur 5432 depuis prod-web-1 (30 s au plus)',
    run: async () => {
      await requireRunning('prod-web-1');
      await attendre(async () => (await dockerExec('prod-web-1', ['python3', '-c', PROBE, 'prod-db'])).code === 0, {
        delai: 30,
        attendu: 'prod-db joignable sur 5432 depuis prod-web-1',
        constat: () => 'connexion refusée ou nom inconnu : prod-web-1 est-il sur prod-back ?'
      });
    }
  },
  {
    id: 'base-injoignable-de-front',
    label: 'la base est injoignable depuis un conteneur posé sur prod-front',
    run: async () => {
      await requireDocker();
      await requireRunning('prod-db');
      const web = await inspect('prod-web-1');
      assert(web, 'Attendu : prod-web-1, dont on emprunte l’image. Constaté : absent.');
      const { code, stderr } = await run('docker', ['run', '--rm', '--network', 'prod-front', '--entrypoint', 'python3', web.Image, '-c', PROBE, 'prod-db'], { timeout: 20000 });
      assert(code !== 0, `Attendu : aucune connexion à prod-db depuis prod-front. Constaté : la base répond (${tail(stderr) || 'connexion établie'}). La base est-elle sur front ?`);
    }
  }
]);

export const hints = [
  'Quatre éléments : une variable pour le mot de passe, une image, un volume, un conteneur. La base ne touche qu’au réseau back.',
  'Le conteneur db : image = docker_image.postgres.image_id, un seul networks_advanced (back), un bloc volumes, la liste env. Pas de bloc ports.',
  'resource "docker_container" "db" { name = "prod-db", image = docker_image.postgres.image_id, env = [...], networks_advanced { name = docker_network.back.name }, volumes { volume_name = docker_volume.db.name, container_path = "/var/lib/postgresql" } }.'
];

export const points = 60;
