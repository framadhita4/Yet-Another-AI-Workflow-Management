---
trigger: glob
description: Guideline for handling file storage in Rust Clean Architecture with CQRS
globs: backend/src/application/**/commands/**/upload*.rs, backend/src/application/common/**/upload*.rs
---

## File Upload Storage Rules

- Every file upload must persist a **Storage entity** containing:
  - `url: String` — pointing to the uploaded file location.
  - `uuid: Uuid` — unique identifier for the file.
- The upload command handler (`UploadFileCommandHandler`):
  - Must save the file to storage (local disk, S3, etc.) via an injected `StorageService` trait.
  - Must generate a `Uuid` for the file.
  - Must persist the storage entity via an injected `StorageRepository` trait.
  - Must return the `Uuid` as the response.

## Example CQRS Command/Handler Skeleton:

```rust
use uuid::Uuid;
use async_trait::async_trait;
use bytes::Bytes;

pub struct UploadFileCommand {
    pub file_name: String,
    pub content_type: String,
    pub data: Bytes,
}

impl Command for UploadFileCommand {}

pub struct UploadFileCommandHandler {
    storage: Arc<dyn StorageService + Send + Sync>,
    repo: Arc<dyn StorageRepository + Send + Sync>,
}

#[async_trait]
impl CommandHandler<UploadFileCommand> for UploadFileCommandHandler {
    type Output = Uuid;

    async fn handle(&self, command: UploadFileCommand) -> Result<Uuid, AppError> {
        let uuid = Uuid::new_v4();
        let url = self.storage.save(uuid, &command.file_name, command.data).await?;
        let entity = StorageEntity { uuid, url };
        self.repo.add(entity).await?;
        Ok(uuid)
    }
}
```
