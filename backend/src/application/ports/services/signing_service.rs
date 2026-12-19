use async_trait::async_trait;

#[async_trait]
pub trait SigningService: Send + Sync {
    async fn verify_package(
        &self,
        package_bytes: &[u8],
        signature_bytes: &[u8],
    ) -> Result<bool, anyhow::Error>;
}
