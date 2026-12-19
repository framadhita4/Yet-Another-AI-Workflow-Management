use async_trait::async_trait;
use ed25519_dalek::{Signature, Verifier, VerifyingKey};

use crate::application::ports::services::signing_service::SigningService;

pub struct Ed25519SigningService {
    verifying_key: VerifyingKey,
}

impl Ed25519SigningService {
    pub fn from_public_key_bytes(bytes: &[u8; 32]) -> Result<Self, anyhow::Error> {
        let verifying_key = VerifyingKey::from_bytes(bytes)
            .map_err(|e| anyhow::anyhow!("invalid Ed25519 public key: {e}"))?;
        Ok(Self { verifying_key })
    }

    pub fn from_hex(hex_str: &str) -> Result<Self, anyhow::Error> {
        let bytes =
            hex::decode(hex_str).map_err(|e| anyhow::anyhow!("invalid hex public key: {e}"))?;
        let arr: [u8; 32] = bytes
            .try_into()
            .map_err(|_| anyhow::anyhow!("public key must be exactly 32 bytes"))?;
        Self::from_public_key_bytes(&arr)
    }
}

#[async_trait]
impl SigningService for Ed25519SigningService {
    async fn verify_package(
        &self,
        package_bytes: &[u8],
        signature_bytes: &[u8],
    ) -> Result<bool, anyhow::Error> {
        let sig_arr: [u8; 64] = signature_bytes
            .try_into()
            .map_err(|_| anyhow::anyhow!("signature must be 64 bytes"))?;
        let signature = Signature::from_bytes(&sig_arr);

        Ok(self.verifying_key.verify(package_bytes, &signature).is_ok())
    }
}

pub struct AlwaysUnsignedService;

#[async_trait]
impl SigningService for AlwaysUnsignedService {
    async fn verify_package(&self, _: &[u8], _: &[u8]) -> Result<bool, anyhow::Error> {
        Ok(false)
    }
}
