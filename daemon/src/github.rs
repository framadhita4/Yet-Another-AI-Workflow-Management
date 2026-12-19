use std::path::Path;

/// Install plugin from GitHub repository into `out/`.
pub(crate) async fn install_from_github(
    repo: &str,
    git_ref: &str,
    path: Option<&str>,
    out: &Path,
) -> anyhow::Result<()> {
    let repo = repo
        .trim()
        .trim_matches('/')
        .trim_start_matches("https://github.com/");
    anyhow::ensure!(
        repo.split('/').count() == 2,
        "repo must be in owner/repo format"
    );

    let url = format!("https://codeload.github.com/{repo}/tar.gz/{git_ref}");
    let bytes = reqwest::Client::new()
        .get(url)
        .send()
        .await?
        .error_for_status()?
        .bytes()
        .await?;

    unpack_github_tar_gz(bytes.as_ref(), out)?;

    if let Some(path) = path {
        let path = path.trim().trim_matches('/');
        if !path.is_empty() {
            let src = out.join(path);
            if !src.exists() {
                anyhow::bail!("path '{path}' not found in repository archive");
            }
            // Move subtree contents into root.
            let tmp = out.join("__yawm_tmp_move");
            if tmp.exists() {
                tokio::fs::remove_dir_all(&tmp).await.ok();
            }
            tokio::fs::rename(&src, &tmp).await?;
            let mut entries = tokio::fs::read_dir(&tmp).await?;
            while let Some(ent) = entries.next_entry().await? {
                let from = ent.path();
                let to = out.join(ent.file_name());
                if to.exists() {
                    // Best-effort cleanup; keep simple behavior.
                    tokio::fs::remove_dir_all(&to).await.ok();
                    tokio::fs::remove_file(&to).await.ok();
                }
                tokio::fs::rename(from, to).await?;
            }
            tokio::fs::remove_dir_all(&tmp).await.ok();
        }
    }

    Ok(())
}

fn unpack_github_tar_gz(bytes: &[u8], out: &Path) -> anyhow::Result<()> {
    use flate2::read::GzDecoder;
    use std::io::Cursor;

    let d = GzDecoder::new(Cursor::new(bytes));
    let mut a = tar::Archive::new(d);

    for entry in a.entries()? {
        let mut entry = entry?;
        let path = entry.path()?;
        let mut comps = path.components();
        // Drop the top-level directory like `repo-sha/`.
        comps.next();
        let stripped: std::path::PathBuf = comps.as_path().to_path_buf();
        if stripped.as_os_str().is_empty() {
            continue;
        }
        let dest = out.join(stripped);
        if let Some(parent) = dest.parent() {
            std::fs::create_dir_all(parent)?;
        }
        entry.unpack(dest)?;
    }

    Ok(())
}
