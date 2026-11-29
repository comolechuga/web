data "terraform_remote_state" "platform" {
  backend = "gcs"
  config = {
    bucket = "lettuce-mcp-tfstate"
    prefix = "platform"
  }
}

# The api repo owns the Swagger UI client; its id labels orders placed there.
data "terraform_remote_state" "api" {
  backend = "gcs"
  config = {
    bucket = "lettuce-mcp-tfstate"
    prefix = "api"
  }
}

locals {
  web_origin   = "https://${data.terraform_remote_state.platform.outputs.hosts.web}"
  origins      = [local.web_origin, var.local_dev_origin]
  api_audience = "https://${data.terraform_remote_state.platform.outputs.hosts.api}"
}

# --- SPA client ---------------------------------------------------------------
# First-party single-page application: authorization code + PKCE, no secret.

resource "auth0_client" "web" {
  name        = "comolechuga-web"
  description = "comolechuga.cl single-page app (authorization code + PKCE)."
  app_type    = "spa"
  logo_uri    = "${local.web_origin}/logo-512.png"

  is_first_party  = true
  oidc_conformant = true

  callbacks           = local.origins
  allowed_logout_urls = local.origins
  web_origins         = local.origins

  grant_types = ["authorization_code", "refresh_token"]

  jwt_configuration {
    alg = "RS256"
  }

  # Rotating refresh tokens: every use returns a new one and invalidates the
  # previous one (reuse detection revokes the whole family).
  refresh_token {
    rotation_type                = "rotating"
    expiration_type              = "expiring"
    leeway                       = 0
    token_lifetime               = 2592000 # 30 days absolute
    infinite_token_lifetime      = false
    idle_token_lifetime          = 604800 # 7 days idle
    infinite_idle_token_lifetime = false
  }
}

# Public client: no client secret at the token endpoint.
resource "auth0_client_credentials" "web" {
  client_id             = auth0_client.web.client_id
  authentication_method = "none"
}

# --- Connections ----------------------------------------------------------------
# The connections are owned by platform (domain connections). A domain
# connection is only automatically available to third-party clients, so the
# first-party SPA enables them for itself, one association each. This does not
# take ownership of the connections.

data "auth0_connection" "login" {
  for_each = toset(["google-oauth2", "Username-Password-Authentication"])
  name     = each.key
}

resource "auth0_connection_client" "web" {
  for_each      = data.auth0_connection.login
  connection_id = each.value.id
  client_id     = auth0_client.web.client_id
}
