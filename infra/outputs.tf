output "client_id" {
  description = "Auth0 client id of the SPA (public; baked into the build as VITE_AUTH0_CLIENT_ID)."
  value       = auth0_client.web.client_id
}

output "api_docs_client_id" {
  description = "Auth0 client id of the API's Swagger UI (public; baked into the build as VITE_API_DOCS_CLIENT_ID)."
  value       = data.terraform_remote_state.api.outputs.docs_client_id
}

output "web_bucket" {
  description = "Bucket that serves https://comolechuga.cl (owned by platform)."
  value       = data.terraform_remote_state.platform.outputs.web_bucket
}

output "auth0_domain" {
  value = data.terraform_remote_state.platform.outputs.auth0_domain
}

output "api_audience" {
  value = local.api_audience
}
