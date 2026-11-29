variable "auth0_cli_login" {
  description = "Use the local Auth0 CLI session instead of client credentials (local plans only)."
  type        = bool
  default     = false
}

variable "local_dev_origin" {
  description = "Origin of the local Vite dev server, allowed as callback, logout URL and web origin."
  type        = string
  default     = "http://localhost:5173"
}
