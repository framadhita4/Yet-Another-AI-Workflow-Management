use std::sync::Arc;
use std::time::{Duration, Instant};

use async_trait::async_trait;
use jsonwebtoken::{decode, decode_header, Algorithm, DecodingKey, Validation};
use serde::Deserialize;
use tokio::sync::RwLock;

use crate::application::errors::app_error::AppError;
use crate::application::ports::external::google_token_verifier::{
    GoogleProfile, GoogleTokenVerifier,
};

const GOOGLE_JWKS_URL: &str = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_TOKEN_URL: &str = "https://oauth2.googleapis.com/token";
const JWKS_TTL: Duration = Duration::from_secs(60 * 60);

#[derive(Clone)]
pub struct GoogleIdTokenVerifier {
    client_id: String,
    client_secret: String,
    http: reqwest::Client,
    jwks: Arc<RwLock<Option<JwksCache>>>,
}

impl GoogleIdTokenVerifier {
    pub fn new(client_id: String, client_secret: String) -> Self {
        // Some environments set `HTTP(S)_PROXY` / `ALL_PROXY` to a non-HTTP scheme (e.g. socks),
        // which reqwest will reject with `invalid URL, scheme is not http`. Ignore env proxies.
        let http = reqwest::Client::builder()
            .no_proxy()
            .timeout(Duration::from_secs(10))
            .build()
            .expect("failed to build reqwest client");

        Self {
            client_id,
            client_secret,
            http,
            jwks: Arc::new(RwLock::new(None)),
        }
    }

    async fn get_jwks(&self) -> Result<JwksResponse, AppError> {
        {
            let cache = self.jwks.read().await;
            if let Some(cache) = cache.as_ref() {
                if cache.fetched_at.elapsed() < JWKS_TTL {
                    return Ok(cache.value.clone());
                }
            }
        }

        let response = self
            .http
            .get(GOOGLE_JWKS_URL)
            .send()
            .await
            .map_err(anyhow::Error::from)?;

        let value = response
            .json::<JwksResponse>()
            .await
            .map_err(anyhow::Error::from)?;

        let mut cache = self.jwks.write().await;
        *cache = Some(JwksCache {
            fetched_at: Instant::now(),
            value: value.clone(),
        });

        Ok(value)
    }

    async fn decoding_key_for_kid(&self, kid: &str) -> Result<DecodingKey, AppError> {
        let jwks = self.get_jwks().await?;
        let key = jwks
            .keys
            .into_iter()
            .find(|k| k.kid.as_deref() == Some(kid) && k.kty == "RSA")
            .ok_or(AppError::Unauthorized)?;

        let n = key.n.ok_or(AppError::Unauthorized)?;
        let e = key.e.ok_or(AppError::Unauthorized)?;

        DecodingKey::from_rsa_components(&n, &e).map_err(|_| AppError::Unauthorized)
    }
}

#[async_trait]
impl GoogleTokenVerifier for GoogleIdTokenVerifier {
    async fn exchange_code(
        &self,
        code: &str,
        redirect_uri: &str,
    ) -> Result<GoogleProfile, AppError> {
        let response = self
            .http
            .post(GOOGLE_TOKEN_URL)
            .form(&[
                ("code", code),
                ("client_id", &self.client_id),
                ("client_secret", &self.client_secret),
                ("redirect_uri", redirect_uri),
                ("grant_type", "authorization_code"),
            ])
            .send()
            .await
            .map_err(anyhow::Error::from)?;

        let token = response
            .json::<TokenResponse>()
            .await
            .map_err(anyhow::Error::from)?;

        self.verify(&token.id_token).await
    }

    async fn verify(&self, id_token: &str) -> Result<GoogleProfile, AppError> {
        let header = decode_header(id_token).map_err(|_| AppError::Unauthorized)?;

        if header.alg != Algorithm::RS256 {
            return Err(AppError::Unauthorized);
        }

        let kid = header.kid.ok_or(AppError::Unauthorized)?;

        let key = self.decoding_key_for_kid(&kid).await?;

        let mut validation = Validation::new(Algorithm::RS256);
        validation.set_audience(&[self.client_id.clone()]);
        validation.set_issuer(&["accounts.google.com", "https://accounts.google.com"]);

        let token = decode::<GoogleIdClaims>(id_token, &key, &validation)
            .map_err(|_| AppError::Unauthorized)?;

        if !token.claims.email_verified {
            return Err(AppError::Unauthorized);
        }

        Ok(GoogleProfile {
            sub: token.claims.sub,
            email: token.claims.email,
            email_verified: token.claims.email_verified,
            name: token.claims.name,
            picture: token.claims.picture,
        })
    }
}

#[derive(Clone)]
struct JwksCache {
    fetched_at: Instant,
    value: JwksResponse,
}

#[derive(Debug, Clone, Deserialize)]
struct JwksResponse {
    keys: Vec<Jwk>,
}

#[derive(Debug, Clone, Deserialize)]
struct Jwk {
    kty: String,
    kid: Option<String>,
    n: Option<String>,
    e: Option<String>,
}

#[derive(Debug, Deserialize)]
struct GoogleIdClaims {
    sub: String,
    email: String,
    email_verified: bool,
    name: Option<String>,
    picture: Option<String>,
}

#[derive(Debug, Deserialize)]
struct TokenResponse {
    id_token: String,
}
