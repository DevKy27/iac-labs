import { assert } from '@othila-academy/lab';
import { envPath, init, tf } from '../../shared/terraform.mjs';
import { tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const DOCKER = 'registry.terraform.io/kreuzwerker/docker';

export const title = 'Déclarer le provider Docker';
export const explain = 'Pourquoi fixer la version du provider dans le code, plutôt que prendre la dernière ?';
export const instructions = `Crée ${envPath()}versions.tf. Deux blocs :
  - terraform { … } : la version de Terraform exigée (required_version = ">= 1.10") et, dans required_providers,
    le provider docker : source "kreuzwerker/docker", version "4.7.0" exactement ;
  - provider "docker" {} : sans réglage, il parle au démon Docker du poste.
Puis, dans ce dossier :
  cd ${envPath()}
  terraform init        le provider vient d'un miroir local de l'environnement : aucun téléchargement
  terraform validate
init crée .terraform/ et .terraform.lock.hcl : ni l'un ni l'autre ne se commite (.gitignore s'en charge).

À expliquer (npx lab submit premier-plan provider) : pourquoi fixer la version du provider dans le code, plutôt que prendre la dernière ?`;

export const checks = avecIndice('premier-plan', 'provider', [
  {
    id: 'provider-docker',
    label: 'le provider kreuzwerker/docker 4.7.0 est déclaré et le dossier s’initialise',
    run: async () => {
      await init();
      const { stdout } = await tf('prod', ['version', '-json']);
      const selected = JSON.parse(stdout || '{}').provider_selections?.[DOCKER];
      assert(selected === '4.7.0', `Attendu : le provider ${DOCKER} en 4.7.0. Constaté : ${selected ?? 'aucun provider docker'}. Vérifie required_providers.`);
      const valid = await tf('prod', ['validate', '-no-color']);
      assert(valid.code === 0, `Attendu : terraform validate réussit. Constaté : ${tail(valid.stderr || valid.stdout)}`);
    }
  }
]);

export const hints = [
  'Deux blocs dans versions.tf : un bloc terraform (exigences) et un bloc provider (réglages).',
  'Dans terraform { required_providers { docker = { source = …, version = … } } } ; puis un bloc provider "docker" vide.',
  'terraform { required_version = ">= 1.10" ; required_providers { docker = { source = "kreuzwerker/docker", version = "4.7.0" } } } et provider "docker" {}, puis terraform init.'
];

export const points = 20;
