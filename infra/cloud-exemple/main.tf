# Exemple Azure volontairement fautif, à scanner sans compte ni identifiant : trivy config infra/cloud-exemple
# Il ne s'applique jamais (aucun « terraform init » ici). Identifiants factices, de lab.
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
  min_tls_version                 = "TLS1_0"
  https_traffic_only_enabled      = false
  allow_nested_items_to_be_public = true
}

resource "azurerm_network_security_group" "web" {
  name                = "nsg-web"
  location            = azurerm_resource_group.valmorin.location
  resource_group_name = azurerm_resource_group.valmorin.name

  security_rule {
    name                       = "ssh-partout"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = "0.0.0.0/0"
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
  administrator_password        = "MotDePasseFactice-DeLab-2026"
  public_network_access_enabled = true
}
