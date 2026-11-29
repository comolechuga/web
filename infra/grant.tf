# --- Grant to the API -------------------------------------------------------------
# The API resource server (owned by the api repo) requires a client grant for
# user access tokens (subject_type_authorization.user = require_client_grant).

resource "auth0_client_grant" "web_api" {
  client_id    = auth0_client.web.client_id
  audience     = local.api_audience
  subject_type = "user"
  scopes       = ["orders:read", "orders:write"]
}
