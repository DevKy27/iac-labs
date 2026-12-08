# TFLint (lab controle) : les règles recommandées pour le langage Terraform, sans plugin à télécharger.
#   tflint --chdir=project/infra/envs/prod --config="$PWD/project/.tflint.hcl"
config {
  call_module_type = "local"
}

plugin "terraform" {
  enabled = true
  preset  = "recommended"
}
