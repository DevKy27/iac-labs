#!/usr/bin/env python3
# Page d'attente d'un serveur nu, sur le port de l'application : nom du serveur, état « nu », bannière si présente.
# /health répond « ok ». Le script de service l'arrête quand l'application démarre.
import http.server, socket, os
BANNER = "/etc/reservations/banniere.txt"
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/health":
            body = "ok\n"
        else:
            body = f"{socket.gethostname()} : serveur nu, aucun service déployé\n"
            if os.path.isfile(BANNER):
                body += open(BANNER, encoding="utf-8").read()
        data = body.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("", 8080), H).serve_forever()
