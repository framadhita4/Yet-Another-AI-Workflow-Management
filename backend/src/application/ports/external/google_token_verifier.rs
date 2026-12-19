use async_trait::async_trait;

use crate::application::errors::app_error::AppError;

pub struct GoogleProfile {
    pub sub: String,
    pub email: String,
    pub email_verified: bool,
    pub name: Option<String>,
    pub picture: Option<String>,
}

#[async_trait]
pub trait GoogleTokenVerifier: Send + Sync {
    /// Exchange an authorization code for a Google profile (Web Server OAuth2 flow).
    ///
    /// `redirect_uri` must match the value used when initiating the OAuth flow. For popup flows
    /// used by some JS libs, this is commonly `"postmessage"`.
    async fn exchange_code(
        &self,
        code: &str,
        redirect_uri: &str,
    ) -> Result<GoogleProfile, AppError>;

    async fn verify(&self, id_token: &str) -> Result<GoogleProfile, AppError>;
}
