use async_trait::async_trait;
use chrono::{Duration, TimeZone, Utc};
use jsonwebtoken::{DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::services::plugin_runtime_token_service::{
    PluginRuntimeTokenClaims, PluginRuntimeTokenService,
};
use crate::application::ports::services::token_service::{AuthClaims, TokenService};

#[derive(Debug, Clone, Serialize, Deserialize)]
struct JwtClaims {
    sub: String,
    email: String,
    exp: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct PluginJwtClaims {
    sub: String,
    email: String,
    yawm_plugin_slug: String,
    exp: usize,
}

pub struct JwtTokenService {
    encoding: EncodingKey,
    decoding: DecodingKey,
    expiration: Duration,
    plugin_expiration: Duration,
}

impl JwtTokenService {
    pub fn new(secret: &str, expiration_hours: i64) -> Result<Self, AppError> {
        if secret.trim().is_empty() {
            return Err(AppError::Validation("JWT_SECRET must not be empty".into()));
        }
        if expiration_hours <= 0 {
            return Err(AppError::Validation(
                "JWT_EXPIRATION_HOURS must be > 0".into(),
            ));
        }

        Ok(Self {
            encoding: EncodingKey::from_secret(secret.as_bytes())
                .map_err(|e| AppError::Validation(e.to_string()))?,
            decoding: DecodingKey::from_secret(secret.as_bytes())
                .map_err(|e| AppError::Validation(e.to_string()))?,
            expiration: Duration::hours(expiration_hours),
            plugin_expiration: Duration::hours(24),
        })
    }

    /// Issue a short-lived JWT for plugin processes (reverse LLM proxy).
    pub fn issue_plugin_token(
        &self,
        user_uuid: Uuid,
        email: &str,
        plugin_slug: &str,
    ) -> Result<String, AppError> {
        let exp = (Utc::now() + self.plugin_expiration).timestamp() as usize;
        let claims = PluginJwtClaims {
            sub: user_uuid.to_string(),
            email: email.to_string(),
            yawm_plugin_slug: plugin_slug.to_string(),
            exp,
        };
        jsonwebtoken::encode(&Header::default(), &claims, &self.encoding)
            .map_err(|e| AppError::Infra(anyhow::Error::msg(e.to_string())))
    }

    pub fn verify_plugin_token(&self, token: &str) -> Result<PluginRuntimeTokenClaims, AppError> {
        let mut validation = Validation::default();
        validation.validate_exp = true;

        let data = jsonwebtoken::decode::<PluginJwtClaims>(token, &self.decoding, &validation)
            .map_err(|_| AppError::Unauthorized)?;
        let user_uuid = Uuid::parse_str(&data.claims.sub).map_err(|_| AppError::Unauthorized)?;
        let plugin_slug = &data.claims.yawm_plugin_slug;
        let expires_at = Utc
            .timestamp_opt(data.claims.exp as i64, 0)
            .single()
            .ok_or(AppError::Unauthorized)?;

        Ok(PluginRuntimeTokenClaims {
            user_uuid,
            email: data.claims.email,
            plugin_slug: plugin_slug.to_string(),
            expires_at,
        })
    }
}

#[async_trait]
impl PluginRuntimeTokenService for JwtTokenService {
    async fn issue(
        &self,
        user_uuid: Uuid,
        email: &str,
        plugin_slug: &str,
    ) -> Result<String, AppError> {
        self.issue_plugin_token(user_uuid, email, plugin_slug)
    }

    async fn verify(&self, token: &str) -> Result<PluginRuntimeTokenClaims, AppError> {
        self.verify_plugin_token(token)
    }
}

#[async_trait]
impl TokenService for JwtTokenService {
    async fn generate(&self, user_uuid: Uuid, email: &str) -> Result<String, AppError> {
        let exp = (Utc::now() + self.expiration).timestamp() as usize;
        let claims = JwtClaims {
            sub: user_uuid.to_string(),
            email: email.to_string(),
            exp,
        };

        jsonwebtoken::encode(&Header::default(), &claims, &self.encoding)
            .map_err(|e| AppError::Infra(anyhow::Error::msg(e.to_string())))
    }

    async fn verify(&self, token: &str) -> Result<AuthClaims, AppError> {
        let mut validation = Validation::default();
        validation.validate_exp = true;

        let data = jsonwebtoken::decode::<JwtClaims>(token, &self.decoding, &validation)
            .map_err(|_| AppError::Unauthorized)?;

        let user_uuid = Uuid::parse_str(&data.claims.sub).map_err(|_| AppError::Unauthorized)?;
        let expires_at = Utc
            .timestamp_opt(data.claims.exp as i64, 0)
            .single()
            .ok_or(AppError::Unauthorized)?;

        Ok(AuthClaims {
            user_uuid,
            email: data.claims.email,
            expires_at,
        })
    }
}
