use std::path::Path;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PreviewFileType {
    TextLike,
    Pdf,
    Docx,
    Unsupported,
}

pub fn detect_preview_file_type(file_name: &str, mime_type: &str) -> PreviewFileType {
    let normalized_mime = mime_type.to_ascii_lowercase();
    if normalized_mime == "application/pdf" || normalized_mime == "application/x-pdf" {
        return PreviewFileType::Pdf;
    }

    if matches!(
        normalized_mime.as_str(),
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            | "application/docx"
            | "application/msword"
    ) {
        return PreviewFileType::Docx;
    }

    if normalized_mime.starts_with("text/")
        || matches!(
            normalized_mime.as_str(),
            "application/json" | "application/csv" | "text/csv"
        )
    {
        return PreviewFileType::TextLike;
    }

    let extension = Path::new(file_name)
        .extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();

    match extension.as_str() {
        "pdf" => PreviewFileType::Pdf,
        "docx" | "doc" => PreviewFileType::Docx,
        "txt" | "md" | "markdown" | "html" | "htm" | "csv" | "json" => PreviewFileType::TextLike,
        _ => PreviewFileType::Unsupported,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_detect_preview_file_type() {
        assert_eq!(detect_preview_file_type("file.pdf", "application/pdf"), PreviewFileType::Pdf);
        assert_eq!(detect_preview_file_type("file.pdf", "application/octet-stream"), PreviewFileType::Pdf);
        assert_eq!(detect_preview_file_type("unknown", "application/pdf"), PreviewFileType::Pdf);

        assert_eq!(detect_preview_file_type("file.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), PreviewFileType::Docx);
        assert_eq!(detect_preview_file_type("file.docx", "application/octet-stream"), PreviewFileType::Docx);
        assert_eq!(detect_preview_file_type("file.doc", "application/msword"), PreviewFileType::Docx);
        assert_eq!(detect_preview_file_type("file.doc", "application/octet-stream"), PreviewFileType::Docx);

        assert_eq!(detect_preview_file_type("file.txt", "text/plain"), PreviewFileType::TextLike);
        assert_eq!(detect_preview_file_type("file.md", "text/markdown"), PreviewFileType::TextLike);
        assert_eq!(detect_preview_file_type("file.json", "application/json"), PreviewFileType::TextLike);
        assert_eq!(detect_preview_file_type("file.csv", "text/csv"), PreviewFileType::TextLike);

        assert_eq!(detect_preview_file_type("file.exe", "application/octet-stream"), PreviewFileType::Unsupported);
    }
}
