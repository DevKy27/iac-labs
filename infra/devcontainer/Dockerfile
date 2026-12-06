# Outillage du cours « Infrastructure as Code ». Cette image est PRÉCONSTRUITE et publiée sur GHCR (ADR-0007) :
# le poste de l'étudiant la télécharge, il ne la construit jamais. Tout est épinglé : la même image pour toute la salle.
# Debian 13 (trixie) en version slim : son Python 3.13 est celui qu'exige ansible-core 2.22. Pas l'image
# devcontainers/base (365 Mio compressés, dont un Git compilé) : c'était plus de la moitié du téléchargement de novembre.
FROM debian:trixie-slim@sha256:a72b4433de1cf7d6bae0c4cee74d0547f58601a643b3375f070c51600d63b6b2

ARG NODE_VERSION=24.22.3
ARG TERRAFORM_VERSION=1.17.2
ARG TF_DOCKER_PROVIDER_VERSION=4.7.0
ARG GH_VERSION=2.105.0
ARG TFLINT_VERSION=0.66.0
ARG TRIVY_VERSION=0.76.2
ARG ANSIBLE_CORE_VERSION=2.22.0
ARG ANSIBLE_LINT_VERSION=26.11.0

# Condensats SHA-256 publiés par les éditeurs, vérifiés à chaque téléchargement (amd64 puis arm64).
ARG NODE_SHA256_AMD64=4f2b175a6d53a5c617a80dba2676238a0688cef28c6da4eba35c7d844e66fcfb
ARG NODE_SHA256_ARM64=6e51a2ada00f0011cc266f65d98922b403d7ad88f809ca2aa615a5fe1ce6e86c
ARG TERRAFORM_SHA256_AMD64=e6f16b2f0b137ee5729caa8c4e79a3bae4ee261acd198a1fcfa8584a6296605b
ARG TERRAFORM_SHA256_ARM64=858e08c181a76b6b223e8c767a8e983922eebe2d062db949a2de66ce040c368c
ARG TF_DOCKER_PROVIDER_SHA256_AMD64=8169b9fed00c32db386a9cc0def03bfb654376f11bf6028ab1ac9516408ff6ef
ARG TF_DOCKER_PROVIDER_SHA256_ARM64=58f6556d86ddedfbd277f0420666a2745ba85767fd5b97ced6564ff4a485d01e
ARG GH_SHA256_AMD64=79e7ab5db738c48777b696e374f8b428f0647debfb424f44d2f426370407fe2f
ARG GH_SHA256_ARM64=b1278c75107423d818f1937fd92cafc9e5e9b606631568f68d7fb816f5885a02
ARG TFLINT_SHA256_AMD64=22be11cadc25cd02401e94c0ccc91aa63467debb8485c2a755d98f4c0a9d1e2e
ARG TFLINT_SHA256_ARM64=1105a0a5ddee7cdac7957a3475571a946b839192ea1bc0c722c6c4686001067e
ARG TRIVY_SHA256_AMD64=bc0fc726e017b8927a62b2d3531d7a84ee01769daf5c99ed866dced54089fdbf
ARG TRIVY_SHA256_ARM64=ab9d51f86e6a5fb936f605faff6b593ac51bc378fff4d3e8b9d58358b9c367c3

SHELL ["/bin/bash", "-o", "pipefail", "-c"]

# Paquets Debian : Git, SSH, ShellCheck, client PostgreSQL (psql, pour lire le state dans tfstate-db), Python d'Ansible.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ca-certificates curl git jq less openssh-client postgresql-client procps python3 python3-venv \
      shellcheck sudo unzip xz-utils \
 && rm -rf /var/lib/apt/lists/*

# L'utilisateur du devcontainer, comme dans l'image devcontainers/base : vscode (1000), sudo sans mot de passe.
RUN groupadd --gid 1000 vscode \
 && useradd --uid 1000 --gid vscode --create-home --shell /bin/bash vscode \
 && echo 'vscode ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/vscode \
 && chmod 0440 /etc/sudoers.d/vscode

# Binaires publiés par leurs éditeurs, pour amd64 (PC, Mac Intel, Codespaces) comme pour arm64 (Apple Silicon).
# Chaque archive est vérifiée par son condensat avant d'être ouverte.
# Le provider Docker de Terraform est déposé dans le miroir local implicite : « terraform init » ne dépend pas du réseau.
RUN arch="$(dpkg --print-architecture)" \
 && case "$arch" in \
      amd64) node_arch=x64; trivy_arch=64bit; A=AMD64 ;; \
      arm64) node_arch=arm64; trivy_arch=ARM64; A=ARM64 ;; \
      *) echo "architecture non prise en charge : $arch" >&2; exit 1 ;; \
    esac \
 && sha() { local v="$1_SHA256_$A"; echo "${!v}"; } \
 && fetch() { curl -fsSLo "$2" "$1" && echo "$3  $2" | sha256sum -c --quiet -; } \
 && cd /tmp \
 && fetch "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-${node_arch}.tar.xz" node.tar.xz "$(sha NODE)" \
 && tar -xJf node.tar.xz -C /usr/local --strip-components=1 --exclude='*.md' --exclude=LICENSE --exclude=include \
 && fetch "https://releases.hashicorp.com/terraform/${TERRAFORM_VERSION}/terraform_${TERRAFORM_VERSION}_linux_${arch}.zip" terraform.zip "$(sha TERRAFORM)" \
 && unzip -q terraform.zip terraform -d /usr/local/bin \
 && fetch "https://github.com/cli/cli/releases/download/v${GH_VERSION}/gh_${GH_VERSION}_linux_${arch}.tar.gz" gh.tar.gz "$(sha GH)" \
 && tar -xzf gh.tar.gz -C /usr/local --strip-components=1 "gh_${GH_VERSION}_linux_${arch}/bin/gh" \
 && fetch "https://github.com/terraform-linters/tflint/releases/download/v${TFLINT_VERSION}/tflint_linux_${arch}.zip" tflint.zip "$(sha TFLINT)" \
 && unzip -q tflint.zip tflint -d /usr/local/bin \
 && fetch "https://github.com/aquasecurity/trivy/releases/download/v${TRIVY_VERSION}/trivy_${TRIVY_VERSION}_Linux-${trivy_arch}.tar.gz" trivy.tar.gz "$(sha TRIVY)" \
 && tar -xzf trivy.tar.gz -C /usr/local/bin trivy \
 && tf_mirror=/usr/local/share/terraform/plugins/registry.terraform.io/kreuzwerker/docker \
 && mkdir -p "$tf_mirror" \
 && fetch "https://github.com/kreuzwerker/terraform-provider-docker/releases/download/v${TF_DOCKER_PROVIDER_VERSION}/terraform-provider-docker_${TF_DOCKER_PROVIDER_VERSION}_linux_${arch}.zip" \
      "$tf_mirror/terraform-provider-docker_${TF_DOCKER_PROVIDER_VERSION}_linux_${arch}.zip" "$(sha TF_DOCKER_PROVIDER)" \
 && rm -f /tmp/*.zip /tmp/*.tar.* \
 && node --version && terraform version && gh --version && tflint --version && trivy --version

# Ansible dans son propre environnement Python : rien ne touche au Python du système.
RUN python3 -m venv /opt/ansible \
 && /opt/ansible/bin/pip install --no-cache-dir "ansible-core==${ANSIBLE_CORE_VERSION}" "ansible-lint==${ANSIBLE_LINT_VERSION}" \
 && for bin in ansible ansible-playbook ansible-galaxy ansible-vault ansible-inventory ansible-config ansible-doc ansible-lint; do \
      ln -s "/opt/ansible/bin/$bin" "/usr/local/bin/$bin"; \
    done \
 && find /opt/ansible -name '__pycache__' -prune -exec rm -rf {} + \
 && ansible --version && ansible-lint --version

# Trivy n'interroge pas le réseau pour ses règles : il utilise celles embarquées dans le binaire épinglé.
# Le résultat ne dépend donc ni du jour ni du réseau de l'école.
# CHECKPOINT_DISABLE : Terraform ne cherche pas s'il existe une version plus récente.
ENV TRIVY_SKIP_CHECK_UPDATE=true \
    CHECKPOINT_DISABLE=1

# Sur Docker Desktop, le dossier monté paraît parfois appartenir à un autre utilisateur juste après une écriture :
# git refuserait alors le dépôt (« dubious ownership »). Le dépôt du cours est le seul que l'on monte ici.
RUN git config --system --add safe.directory '*'
