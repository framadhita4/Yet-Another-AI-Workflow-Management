use async_trait::async_trait;

#[async_trait]
pub trait EncryptionService: Send + Sync {
    async fn encrypt(&self, plaintext: &str) -> Result<String, anyhow::Error>;
    async fn decrypt(&self, ciphertext: &str) -> Result<String, anyhow::Error>;
}
