import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { ROOT, run, tail } from '../../shared/run.mjs';
import { avecIndice } from '../../shared/indice.mjs';

const DIR = 'project/cloud-exemple';
const trivy = (args) => run('trivy', ['config', '--quiet', ...args, DIR], { timeout: 120000, env: { TRIVY_SKIP_CHECK_UPDATE: 'true' } });

export const title = 'Conformité d’un code d’infrastructure';
export const explain = 'Choisis un défaut corrigé : quelle attaque réelle empêche-t-il ? Et que Trivy ne verra-t-il jamais ?';
export const instructions = `infra/cloud-exemple/ décrit une petite infrastructure Azure, jamais appliquée. Copie-la dans ton projet et scanne-la :
  cp -r infra/cloud-exemple project/cloud-exemple
  trivy config --severity HIGH,CRITICAL project/cloud-exemple
Corrige le code jusqu'à ce que la commande ne trouve plus rien : chaque défaut a un identifiant (AZU-…), une
explication et un lien. Ne supprime aucune ressource : corrige ses réglages. Le mot de passe de la base, lui, sort du
code : une variable sensitive. Puis :
  trivy config --severity HIGH,CRITICAL --exit-code 1 project/cloud-exemple ; echo $?     0
Commite.

À expliquer (npx lab submit securite conformite) : choisis un défaut corrigé : quelle attaque réelle empêche-t-il ? Et que Trivy ne verra-t-il jamais ?`;

export const checks = avecIndice('securite', 'conformite', [
  {
    id: 'trivy-sans-eleve',
    label: 'trivy config ne trouve aucun défaut élevé ou critique dans project/cloud-exemple, ses quatre ressources toujours là',
    run: async () => {
      assert(existsSync(path.join(ROOT, DIR)), `Attendu : ${DIR}/. Constaté : absent. cp -r infra/cloud-exemple project/cloud-exemple`);
      // Garde-fou, pas une correction : supprimer une ressource fautive n'est pas la corriger.
      const declared = readdirSync(path.join(ROOT, DIR))
        .filter((f) => f.endsWith('.tf'))
        .flatMap((f) => [...readFileSync(path.join(ROOT, DIR, f), 'utf8').matchAll(/^resource\s+"(azurerm_\w+)"/gm)].map((m) => m[1]));
      assert(declared.length >= 4, `Attendu : les quatre ressources de l'exemple. Constaté : ${declared.join(', ') || 'aucune'}. Corrige leurs réglages, ne les supprime pas.`);
      const r = await trivy(['--severity', 'HIGH,CRITICAL', '--exit-code', '1', '--format', 'json']);
      if (r.code !== 0) {
        let found = [];
        try {
          found = JSON.parse(r.stdout).Results.flatMap((x) => x.Misconfigurations ?? []).map((m) => `${m.ID} (${m.Title})`);
        } catch {
          found = [tail(r.stderr || r.stdout, 2)];
        }
        assert(false, `Attendu : 0 défaut élevé ou critique. Constaté : ${found.length} — ${found.slice(0, 3).join(' ; ')}.`);
      }
    }
  }
]);

export const hints = [
  'Que dit trivy config --severity HIGH,CRITICAL project/cloud-exemple : quels identifiants, sur quelles ressources ?',
  'Chaque défaut a sa page (lien avd.aquasec.com) : la résolution y est écrite. Les règles réseau (network_rules), la version de TLS, le trafic HTTPS, l’accès public, la règle SSH ouverte à 0.0.0.0/0.',
  'Stockage : min_tls_version = "TLS1_2", https_traffic_only_enabled = true, allow_nested_items_to_be_public = false, network_rules { default_action = "Deny" } ; NSG : source_address_prefix = "10.0.0.0/24" ; base : public_network_access_enabled = false.'
];

export const points = 50;
