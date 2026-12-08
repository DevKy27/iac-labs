# Corrigé — `deploiement`

## La table de correspondance

| `provision.sh` | Désormais |
|---|---|
| `docker network create prod-front` | Terraform : `docker_network` (module `plateforme`) |
| `docker run … --name prod-web-1 IMAGE` | Terraform : `docker_container` (module `plateforme`) |
| `-e DB_HOST, -e DB_USER, -e DB_PASSWORD` | Ansible : le fichier d'environnement (`copy`, puis `template` au lab `roles`) |
| « page d'accueil : port 8080 » | Ansible : le code (`unarchive`), le service (`service`), la vérification (`uri`) |
| le mot de passe en clair dans le script | disparaît… au lab `securite` |

## La solution en un écran

Les quatre tâches complétées de `project/ansible/deploy.yml` :

```yaml
- name: Code de la version dans /opt/reservations
  ansible.builtin.unarchive:
    src: "{{ build_archive }}"
    dest: /opt/reservations

- name: Fichier d'environnement de l'application
  ansible.builtin.copy:
    dest: /etc/reservations/reservations.env
    owner: root
    group: root
    mode: "0600"
    content: |
      APP_VERSION={{ app_version }}
      APP_COMMIT={{ app_commit }}
      DB_HOST=dev-db
      DB_NAME=reservations
      DB_USER=reservations
      DB_PASSWORD=lab-dev-password
      LOG_LEVEL=info

- name: Service démarré
  ansible.builtin.service:
    name: reservations
    state: started

- name: Le service est prêt (base joignable)
  ansible.builtin.uri:
    url: http://localhost:8080/ready
  register: ready
  retries: 15
  delay: 2
  until: ready.status == 200
```

`curl -s http://dev-lb/version` rend le commit du dernier changement de `app/` ; `/ready` rend `{"status":"ready"}` ;
un second passage annonce `changed=0` ; `ansible-lint --profile min deploy.yml` passe.

## Erreurs classiques

| Symptôme | Cause | Réflexe |
|---|---|---|
| `Source … not found` sur la tâche du code | l'archive n'a pas été fabriquée (tâche fournie modifiée, `npm ci` sans réseau) | lire l'échec de la tâche « Fabriquer l'archive » |
| `/ready` en 503, raison « authentification refusée » | mot de passe de dev mal recopié | celui de `project/infra/envs/dev/terraform.tfvars` |
| Le passage échoue sur la dernière tâche après 30 s | le service n'a pas démarré : utilisateur absent, fichier d'environnement illisible | `ansible dev -b -m ansible.builtin.command -a "tail /var/log/reservations/reservations.log"` |
| `/ready` « vert » sans l'application | c'est la page d'attente qui répond (texte, pas JSON) | `curl -s http://dev-lb/version` |
| Changer `LOG_LEVEL` ne change rien | la tâche est `changed`, mais rien ne redémarre l'application | le handler, au lab `roles` |

## Bonus

`db_host` en variable (`vars:`), utilisée dans le fichier d'environnement, et avant la tâche du code :

```yaml
- name: La base est joignable
  ansible.builtin.wait_for:
    host: "{{ db_host }}"
    port: 5432
    timeout: 5
    msg: "La base {{ db_host }} ne répond pas sur 5432 : rien n'a été modifié sur le serveur."
```

## Ce que ça ne sait pas encore faire

Tout est écrit pour dev : lancé sur prod, ce playbook pointe la base de dev. Et un réglage modifié ne redémarre
pas l'application. C'est le lab `roles`.
