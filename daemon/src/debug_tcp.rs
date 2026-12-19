use serde_json::json;
use std::path::PathBuf;

/// Optional TCP line-based JSON-RPC (debug): send one JSON per line, receive one per line.
pub(crate) async fn run_debug_tcp_listener(port: u16, _data_dir: PathBuf) -> anyhow::Result<()> {
    use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
    use tokio::net::TcpListener;

    let addr = format!("0.0.0.0:{port}");
    let listener = TcpListener::bind(&addr).await?;
    tracing::info!(addr, "debug TCP listener (echo JSON lines)");
    loop {
        let (sock, peer) = listener.accept().await?;
        tokio::spawn(async move {
            let (r, mut w) = sock.into_split();
            let mut lines = BufReader::new(r).lines();
            while let Ok(Some(l)) = lines.next_line().await {
                if l.trim().is_empty() {
                    continue;
                }
                let resp = json!({ "jsonrpc": "2.0", "id": null, "result": { "echo": l } });
                let s = format!("{resp}\n");
                if w.write_all(s.as_bytes()).await.is_err() {
                    break;
                }
            }
            tracing::debug!(?peer, "debug connection closed");
        });
    }
}
