#!/bin/sh
# Processus principal d'un serveur du cours. Du code déjà déployé (redémarrage du conteneur) : on relance
# l'application. Sinon : la page d'attente du serveur nu, sur le port de l'application (8080). sshd au premier plan,
# sans attendre ; -e : journaux de sshd dans docker logs.
if [ -f /opt/reservations/src/server.js ]; then
  /etc/init.d/reservations start-if-deployed &
else
  start-stop-daemon --start --quiet --background --make-pidfile --pidfile /run/attente.pid \
    --chuid deploy --output /var/log/reservations/attente.log --exec /usr/bin/python3 -- /usr/local/sbin/attente
fi
exec /usr/sbin/sshd -D -e
