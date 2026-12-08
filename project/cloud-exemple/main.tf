# Exemple Azure, copié de infra/cloud-exemple au lab securite, puis corrigé jusqu'à ce que trivy config ne trouve
# plus de défaut élevé ni critique. Il ne s'applique jamais (aucun « terraform init » ici).
terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
}

# Le mot de passe de la base n'est plus écrit dans le code : il est fourni à l'exécution, et masqué dans les sorties.
variable "db_password" {
  type      = string
  sensitive = true
}

resource "azurerm_resource_group" "valmorin" {
  name     = "rg-valmorin-reservations"
  location = "francecentral"
}

resource "azurerm_storage_account" "sauvegardes" {
  name                            = "valmorinsauvegardes"
  resource_group_name             = azurerm_resource_group.valmorin.name
  location                        = azurerm_resource_group.valmorin.location
  account_tier                    = "Standard"
  account_replication_type        = "LRS"
  min_tls_version                 = "TLS1_2"
  https_traffic_only_enabled      = true
  allow_nested_items_to_be_public = false

  # Personne n'entre par défaut ; les services Azure (sauvegarde) gardent leur accès.
  network_rules {
    default_action = "Deny"
    bypass         = ["AzureServices"]
  }
}

resource "azurerm_network_security_group" "web" {
  name                = "nsg-web"
  location            = azurerm_resource_group.valmorin.location
  resource_group_name = azurerm_resource_group.valmorin.name

  security_rule {
    name                       = "ssh-bastion"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = "10.0.0.0/24"
    destination_address_prefix = "*"
  }
}

resource "azurerm_postgresql_flexible_server" "db" {
  name                          = "valmorin-db"
  resource_group_name           = azurerm_resource_group.valmorin.name
  location                      = azurerm_resource_group.valmorin.location
  version                       = "16"
  sku_name                      = "B_Standard_B1ms"
  administrator_login           = "valmorin"
  administrator_password        = var.db_password
  public_network_access_enabled = false
}
