//! Authentication. v0.1 ships a development token verifier; OIDC (Keycloak or
//! any compliant IdP) replaces it in CT-011 behind the same `Principal` type.
//!
//! Tokens are compared by SHA-256 hash, so the token file never needs to
//! contain plaintext secrets and comparisons are not length/time revealing.

use crate::error::ApiError;
use crate::rbac::Role;
use crate::state::AppState;
use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use pelorus_domain::{TenantId, UserId};
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::path::Path;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Principal {
    pub user_id: UserId,
    pub tenant_id: TenantId,
    pub display_name: String,
    pub roles: Vec<Role>,
}

impl Principal {
    pub fn require(&self, permission: &'static str) -> Result<(), ApiError> {
        if self.roles.iter().any(|r| r.has(permission)) { Ok(()) } else { Err(ApiError::Forbidden(permission)) }
    }
}

#[derive(Debug, Deserialize)]
struct TokenEntry {
    /// Hex SHA-256 of the bearer token.
    token_sha256: String,
    user_id: UserId,
    tenant_id: TenantId,
    display_name: String,
    roles: Vec<Role>,
}

#[derive(Debug, Clone, Default)]
pub struct TokenVerifier {
    by_hash: HashMap<String, Principal>,
}

impl TokenVerifier {
    pub fn from_file(path: &Path) -> Result<Self, String> {
        let src = std::fs::read_to_string(path).map_err(|e| format!("{}: {e}", path.display()))?;
        let entries: Vec<TokenEntry> = serde_json::from_str(&src).map_err(|e| format!("{}: {e}", path.display()))?;
        Ok(Self::from_entries(entries))
    }

    fn from_entries(entries: Vec<TokenEntry>) -> Self {
        let by_hash = entries
            .into_iter()
            .map(|e| {
                let p = Principal {
                    user_id: e.user_id,
                    tenant_id: e.tenant_id,
                    display_name: e.display_name,
                    roles: e.roles,
                };
                (e.token_sha256.to_ascii_lowercase(), p)
            })
            .collect();
        Self { by_hash }
    }

    /// Register a principal for a plaintext token (tests / bootstrap).
    pub fn with_token(mut self, token: &str, principal: Principal) -> Self {
        self.by_hash.insert(hash_token(token), principal);
        self
    }

    pub fn verify(&self, token: &str) -> Option<Principal> {
        self.by_hash.get(&hash_token(token)).cloned()
    }
}

pub fn hash_token(token: &str) -> String {
    hex::encode(Sha256::digest(token.as_bytes()))
}

impl FromRequestParts<AppState> for Principal {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &AppState) -> Result<Self, Self::Rejection> {
        let header = parts
            .headers
            .get(axum::http::header::AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .ok_or(ApiError::Unauthorized)?;
        let token = header.strip_prefix("Bearer ").ok_or(ApiError::Unauthorized)?.trim();
        if token.is_empty() {
            return Err(ApiError::Unauthorized);
        }
        state.tokens.verify(token).ok_or(ApiError::Unauthorized)
    }
}
