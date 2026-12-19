use aes_gcm::{aead::Aead, Aes256Gcm, KeyInit};
use async_trait::async_trait;
use base64::{engine::general_purpose::STANDARD as B64, Engine as _};

use crate::application::ports::services::encryption_service::EncryptionService;

#[derive(Clone)]
pub struct AesGcmEncryptionService {
    cipher: Aes256Gcm,
}

impl AesGcmEncryptionService {
    /// `key_bytes` must be 32 bytes (AES-256).
    pub fn new(key_bytes: [u8; 32]) -> Self {
        let cipher = Aes256Gcm::new_from_slice(&key_bytes).expect("valid key length");
        Self { cipher }
    }

    pub fn from_hex_key(hex_key: &str) -> Result<Self, anyhow::Error> {
        let key_raw = hex::decode(hex_key.trim())?;
        let key_bytes: [u8; 32] = key_raw
            .try_into()
            .map_err(|_| anyhow::anyhow!("ENCRYPTION_KEY must be 32 bytes hex (64 chars)"))?;
        Ok(Self::new(key_bytes))
    }
}

#[async_trait]
impl EncryptionService for AesGcmEncryptionService {
    async fn encrypt(&self, plaintext: &str) -> Result<String, anyhow::Error> {
        // Format: base64(nonce(12) || ciphertext)
        let mut nonce = [0u8; 12];
        getrandom::fill(&mut nonce).map_err(|e| anyhow::anyhow!("rng failed: {e}"))?;

        let ciphertext = self
            .cipher
            .encrypt((&nonce).into(), plaintext.as_bytes())
            .map_err(|_| anyhow::anyhow!("encryption failed"))?;

        let mut out = Vec::with_capacity(12 + ciphertext.len());
        out.extend_from_slice(&nonce);
        out.extend_from_slice(&ciphertext);
        Ok(B64.encode(out))
    }

    async fn decrypt(&self, ciphertext: &str) -> Result<String, anyhow::Error> {
        let raw = B64.decode(ciphertext.trim())?;
        if raw.len() < 13 {
            return Err(anyhow::anyhow!("ciphertext too short"));
        }
        let (nonce, ct) = raw.split_at(12);
        let nonce: [u8; 12] = nonce
            .try_into()
            .map_err(|_| anyhow::anyhow!("invalid nonce length"))?;

        let plaintext = self
            .cipher
            .decrypt((&nonce).into(), ct)
            .map_err(|_| anyhow::anyhow!("decryption failed"))?;
        Ok(String::from_utf8(plaintext)?)
    }
}
