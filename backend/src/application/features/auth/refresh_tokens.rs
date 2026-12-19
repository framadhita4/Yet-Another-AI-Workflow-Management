use chrono::{Duration, Utc};
use hex::ToHex;
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::refresh_token_repository::RefreshTokenRepository;

pub async fn generate_refresh_token_pair<R: RefreshTokenRepository>(
    repo: &R,
    user_uuid: Uuid,
    refresh_token_days: i64,
) -> Result<String, AppError> {
    if refresh_token_days <= 0 {
        return Err(AppError::Validation(
            "REFRESH_TOKEN_DAYS must be > 0".into(),
        ));
    }

    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|e| AppError::Infra(anyhow::Error::msg(e.to_string())))?;
    let raw = hex::encode(bytes);

    let mut hasher = Sha256::new();
    hasher.update(raw.as_bytes());
    let hashed = format!("{}", hasher.finalize().encode_hex::<String>());

    let expires_at = Utc::now() + Duration::days(refresh_token_days);
    repo.create(user_uuid, hashed, expires_at).await?;

    Ok(raw)
}
