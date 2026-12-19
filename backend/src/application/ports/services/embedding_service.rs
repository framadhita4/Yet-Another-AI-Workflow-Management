use async_trait::async_trait;

#[async_trait]
pub trait EmbeddingService: Send + Sync {
    async fn embed(&self, texts: &[String]) -> Result<Vec<Vec<f32>>, anyhow::Error>;
    async fn embed_query(&self, texts: &[String]) -> Result<Vec<Vec<f32>>, anyhow::Error> {
        self.embed(texts).await
    }
    fn dimensions(&self) -> usize;
}
