import { assert } from '@othila-academy/lab';
import { handlerHosts, hostsOf, inventory, playbookWithGroupVar, requireZeroChange } from '../../shared/ansible.mjs';
import { get, seen } from '../../shared/http.mjs';
import { attach } from '../../shared/serveurs.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Les trois environnements';
export const explain = 'Qu’est-ce qui, dans ton rôle, garantit qu’un réglage de test ne redémarre jamais la production ?';
export const instructions = `Dans site.yml, remplace hosts: dev par hosts: web. Puis :
  ansible-playbook site.yml
  curl -s http://dev-lb/ready ; curl -s http://test-lb/ready ; curl -s http://prod-lb/ready
  ansible-playbook site.yml          changed=0 partout
La production, mal configurée à la première étape, est réparée : le gabarit a changé, le handler a redémarré ses
serveurs. deploy.yml ne sert plus : supprime-le (git rm deploy.yml), commite.

À expliquer (npx lab submit roles trois-envs) : qu'est-ce qui, dans ton rôle, garantit qu'un réglage de test ne redémarre jamais la production ?`;

export const checks = avecIndice('roles', 'trois-envs', [
  {
    id: 'ready-trois-envs',
    label: 'chaque serveur web des trois environnements sert /ready en HTTP 200',
    run: async () => {
      await attach();
      const web = hostsOf(await inventory(), 'web');
      assert(web.length >= 4, `Attendu : les serveurs de dev, test et prod dans le groupe web. Constaté : ${web.join(', ') || 'aucun'}.`);
      for (const host of web) {
        const r = await get(`http://${host}:8080/ready`);
        assert(r.status === 200 && r.json?.status === 'ready', `Attendu : /ready de l'application en HTTP 200 sur ${host}. Constaté : ${seen(r)}${r.json?.reason ? ` (${r.json.reason})` : ''}. hosts: web dans site.yml, puis ansible-playbook site.yml.`);
      }
    }
  },
  {
    id: 'site-zero-changement',
    label: 'un nouveau passage de site.yml sur les trois environnements annonce changed=0 (le check le lance)',
    run: async () => {
      await requireZeroChange('site.yml', [], 4);
    }
  },
  {
    id: 'un-seul-env-redemarre',
    label: 'un réglage changé pour test ne redémarrerait que les serveurs de test (passage à blanc, --check)',
    run: async () => {
      const inv = await inventory();
      const r = await playbookWithGroupVar('site.yml', 'test', { log_level: 'debug' }, ['--check']);
      assert(r.code === 0, `Attendu : un passage à blanc sans erreur. Constaté : ${r.why}.`);
      const restarted = handlerHosts(r.stdout);
      const test = hostsOf(inv, 'test');
      assert(test.every((h) => restarted.includes(h)), `Attendu : les serveurs de test redémarrés (${test.join(', ')}). Constaté : ${restarted.join(', ') || 'aucun'}. hosts: web dans site.yml ?`);
      const others = restarted.filter((h) => !test.includes(h));
      assert(others.length === 0, `Attendu : rien d'autre que test. Constaté : ${others.join(', ')} redémarrerait aussi.`);
    }
  }
]);

export const hints = [
  'Que disent les curl sur /ready, et le récapitulatif de ansible-playbook site.yml, machine par machine ?',
  'site.yml vise un groupe : web contient dev, test et prod. Si prod reste rouge, le handler a-t-il redémarré ses serveurs (RUNNING HANDLER) ?',
  'hosts: web dans site.yml ; ansible-playbook site.yml ; puis une seconde fois pour changed=0 ; git rm deploy.yml.'
];

export const points = 50;
