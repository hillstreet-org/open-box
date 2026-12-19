---
agent_auth:
  skill: https://open-box.space/.well-known/agent-skills/open-box-api/SKILL.md
  register_uri: https://clerk.open-box.space/oauth/register
  registration_methods:
    - type: oauth_dynamic_client_registration
      endpoint: https://clerk.open-box.space/oauth/register
      authorization_endpoint: https://clerk.open-box.space/oauth/authorize
      token_endpoint: https://clerk.open-box.space/oauth/token
      grant_types_supported:
        - authorization_code
        - refresh_token
      code_challenge_methods_supported:
        - S256
      credential_use: "Authorization: Bearer <access_token> to its matching protected resource"
---

# Open Box auth.md

Open Box exposes an authenticated API gateway and an OAuth-protected MCP server for AI agents.

## Audience and services

- API resource: https://api.open-box.space
- MCP resource: https://mcp.open-box.space/mcp
- OAuth authorization server: https://clerk.open-box.space
- Authorization Server Metadata: https://clerk.open-box.space/.well-known/oauth-authorization-server
- OpenID Provider Metadata: https://clerk.open-box.space/.well-known/openid-configuration
- API Protected Resource Metadata: https://api.open-box.space/.well-known/oauth-protected-resource
- MCP Protected Resource Metadata: https://mcp.open-box.space/.well-known/oauth-protected-resource/mcp
- MCP Server Card: https://open-box.space/.well-known/mcp/server-card.json
- Agent skill: https://open-box.space/.well-known/agent-skills/open-box-api/SKILL.md

## Agent registration and authentication

Agents that support OAuth dynamic client registration can use the registration endpoint advertised by Clerk's Authorization Server Metadata. Use Authorization Code with PKCE (S256), complete Clerk's user sign-in and consent flow, and request only the scopes required by the service. Passive discovery must not submit registration or consent requests.

The MCP endpoint accepts Clerk OAuth access tokens for the MCP resource. Access is additionally restricted by the Worker's user allowlists and role-based tool permissions. The API gateway verifies Clerk-issued session JWTs and applies its user and organization role checks; an MCP access token is not documented as an API credential. API clients should obtain an authorized Clerk session token through the Open Box sign-in flow.
