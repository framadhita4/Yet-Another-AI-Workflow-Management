use std::io::Read;

use crate::application::errors::app_error::AppError;
use crate::application::ports::services::temp_file_store::TempFileData;

use super::file_type::{detect_preview_file_type, PreviewFileType};

pub fn extract_text_from_temp_file(file: TempFileData) -> Result<String, AppError> {
    extract_text(
        &file.metadata.file_name,
        &file.metadata.mime_type,
        &file.bytes,
    )
}

pub fn extract_text(file_name: &str, mime_type: &str, bytes: &[u8]) -> Result<String, AppError> {
    match detect_preview_file_type(file_name, mime_type) {
        PreviewFileType::TextLike => extract_text_from_utf8(bytes, file_name),
        PreviewFileType::Pdf => extract_text_from_pdf(bytes, file_name),
        PreviewFileType::Docx => extract_text_from_docx(bytes, file_name),
        PreviewFileType::Unsupported => Err(AppError::Validation(format!(
            "file type for `{}` is not supported for extraction yet",
            file_name
        ))),
    }
}

fn extract_text_from_utf8(bytes: &[u8], file_name: &str) -> Result<String, AppError> {
    let text = std::str::from_utf8(bytes).map_err(|_| {
        AppError::Validation(format!(
            "uploaded file `{}` is not valid UTF-8 text",
            file_name
        ))
    })?;

    // Strip UTF-8 BOM if present
    let clean = text.strip_prefix('\u{feff}').unwrap_or(text);
    Ok(clean.to_string())
}

fn extract_text_from_pdf(bytes: &[u8], file_name: &str) -> Result<String, AppError> {
    let pages = pdf_extract::extract_text_from_mem_by_pages(bytes).map_err(|err| {
        AppError::Validation(format!(
            "failed to extract text from PDF `{}`: {err}",
            file_name
        ))
    })?;

    Ok(pages
        .iter()
        .map(|page| reflow_pdf_text(page))
        .filter(|page| !page.is_empty())
        .collect::<Vec<_>>()
        .join("\n\n"))
}

/// PDF text contains visual line wraps rather than semantic paragraphs. Some
/// generators also make `pdf-extract` emit two newlines for every rendered
/// line when their line height is large. Reflow those lines before chunking so
/// a paragraph delimiter does not accidentally become a line delimiter.
fn reflow_pdf_text(text: &str) -> String {
    let lines: Vec<&str> = text
        .lines()
        .map(str::trim)
        .filter(|line| !line.is_empty())
        .collect();

    if lines.is_empty() {
        return String::new();
    }

    let typical_line_length = median_line_length(&lines);
    let mut blocks = Vec::new();
    let mut block = lines[0].to_string();

    for pair in lines.windows(2) {
        let previous_line = pair[0];
        let next_line = pair[1];

        if is_pdf_block_boundary(&block, previous_line, next_line, typical_line_length) {
            blocks.push(block);
            block = next_line.to_string();
        } else {
            join_pdf_line(&mut block, next_line);
        }
    }

    blocks.push(block);
    blocks.join("\n\n")
}

fn median_line_length(lines: &[&str]) -> usize {
    let mut lengths: Vec<usize> = lines
        .iter()
        .map(|line| line.chars().count())
        .filter(|length| *length >= 20)
        .collect();

    if lengths.is_empty() {
        return lines
            .iter()
            .map(|line| line.chars().count())
            .max()
            .unwrap_or(1);
    }

    lengths.sort_unstable();
    lengths[lengths.len() / 2]
}

fn is_pdf_block_boundary(
    block: &str,
    previous_line: &str,
    next_line: &str,
    typical_line_length: usize,
) -> bool {
    if looks_like_list_or_section(next_line) {
        return true;
    }

    if looks_like_list_or_section(previous_line) {
        return true;
    }

    let previous_length = previous_line.chars().count();
    let is_short_line = previous_length.saturating_mul(4) < typical_line_length.saturating_mul(3);
    if !is_short_line {
        return false;
    }

    ends_sentence(previous_line) || looks_like_heading(block)
}

fn ends_sentence(line: &str) -> bool {
    let ending = line.trim_end_matches(|character: char| {
        character == '"' || character == '\'' || character == ')' || character == ']'
    });
    ending
        .chars()
        .last()
        .is_some_and(|character| matches!(character, '.' | '!' | '?' | ':'))
}

fn looks_like_heading(text: &str) -> bool {
    if text
        .chars()
        .last()
        .is_some_and(|character| matches!(character, '.' | '!' | '?'))
    {
        return false;
    }

    let words: Vec<&str> = text.split_whitespace().collect();
    if words.is_empty() || words.len() > 20 {
        return false;
    }

    let significant_words: Vec<&str> = words
        .iter()
        .copied()
        .filter(|word| word.chars().any(char::is_alphabetic))
        .collect();
    let capitalized = significant_words
        .iter()
        .filter(|word| {
            word.chars()
                .find(|character| character.is_alphabetic())
                .is_some_and(char::is_uppercase)
        })
        .count();

    capitalized.saturating_mul(2) >= significant_words.len()
}

fn looks_like_list_or_section(line: &str) -> bool {
    let trimmed = line.trim_start();
    if trimmed.starts_with("- ")
        || trimmed.starts_with("* ")
        || trimmed.starts_with("+ ")
        || trimmed.starts_with("• ")
    {
        return true;
    }

    let Some(first_word) = trimmed.split_whitespace().next() else {
        return false;
    };
    let marker = first_word.trim_end_matches(['.', ')']);
    first_word.len() > marker.len()
        && (marker.chars().all(|character| character.is_ascii_digit())
            || (marker.chars().count() == 1
                && marker
                    .chars()
                    .all(|character| character.is_ascii_alphabetic())))
}

fn join_pdf_line(block: &mut String, line: &str) {
    if block.ends_with('-') {
        block.pop();
    } else if !block.chars().last().is_some_and(char::is_whitespace) {
        block.push(' ');
    }
    block.push_str(line);
}

fn extract_text_from_docx(bytes: &[u8], file_name: &str) -> Result<String, AppError> {
    let cursor = std::io::Cursor::new(bytes);
    let mut archive = zip::ZipArchive::new(cursor).map_err(|err| {
        if file_name.to_ascii_lowercase().ends_with(".doc") {
            AppError::Validation(format!(
                "failed to parse `{}`: legacy binary .doc format is not supported. Please convert it to .docx or .pdf.",
                file_name
            ))
        } else {
            AppError::Validation(format!(
                "failed to parse docx `{}`: invalid or corrupted archive ({err})",
                file_name
            ))
        }
    })?;

    let mut xml_content = String::new();
    {
        let mut document_xml = archive.by_name("word/document.xml").map_err(|_| {
            AppError::Validation(format!(
                "failed to parse docx `{}`: missing `word/document.xml`",
                file_name
            ))
        })?;
        document_xml
            .read_to_string(&mut xml_content)
            .map_err(|err| {
                AppError::Validation(format!(
                    "failed to read `word/document.xml` from `{}`: {err}",
                    file_name
                ))
            })?;
    }

    parse_docx_document_xml(&xml_content, file_name)
}

fn parse_docx_document_xml(xml: &str, file_name: &str) -> Result<String, AppError> {
    let doc = roxmltree::Document::parse(xml).map_err(|err| {
        AppError::Validation(format!(
            "failed to parse XML in docx `{}`: {err}",
            file_name
        ))
    })?;

    let mut paragraphs = Vec::new();

    for node in doc.descendants() {
        if node.is_element() && node.tag_name().name() == "p" {
            let mut para_text = String::new();
            collect_p_text(node, &mut para_text);

            let trimmed = para_text.trim();
            if !trimmed.is_empty() {
                paragraphs.push(trimmed.to_string());
            }
        }
    }

    Ok(paragraphs.join("\n\n"))
}

fn collect_p_text(node: roxmltree::Node, out: &mut String) {
    for child in node.children() {
        if child.is_element() {
            match child.tag_name().name() {
                "t" => {
                    if let Some(text) = child.text() {
                        out.push_str(text);
                    }
                }
                "tab" => {
                    out.push('\t');
                }
                "br" => {
                    out.push('\n');
                }
                "p" => {
                    // Do not recurse into nested paragraphs if present
                }
                _ => {
                    collect_p_text(child, out);
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use zip::write::SimpleFileOptions;

    #[test]
    fn test_extract_utf8_plain() {
        let content = "Hello, world!\nSecond line.";
        let res = extract_text("test.txt", "text/plain", content.as_bytes()).unwrap();
        assert_eq!(res, content);
    }

    #[test]
    fn test_extract_utf8_bom() {
        let content = "\u{feff}Hello, with BOM!";
        let res = extract_text("test.md", "text/markdown", content.as_bytes()).unwrap();
        assert_eq!(res, "Hello, with BOM!");
    }

    #[test]
    fn test_extract_utf8_invalid() {
        let invalid = vec![0xff, 0xfe, 0xfd];
        let err = extract_text("test.txt", "text/plain", &invalid).unwrap_err();
        match err {
            AppError::Validation(msg) => assert!(msg.contains("not valid UTF-8")),
            _ => panic!("unexpected error type"),
        }
    }

    #[test]
    fn test_extract_docx_valid() {
        let xml = r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:r><w:t>First</w:t></w:r>
      <w:r><w:t xml:space="preserve"> paragraph</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:t>Second paragraph with </w:t></w:r>
      <w:r><w:t>multiple runs.</w:t></w:r>
    </w:p>
  </w:body>
</w:document>"#;

        let mut buffer = Vec::new();
        {
            let mut zip = zip::ZipWriter::new(std::io::Cursor::new(&mut buffer));
            let options =
                SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
            zip.start_file("word/document.xml", options).unwrap();
            zip.write_all(xml.as_bytes()).unwrap();
            zip.finish().unwrap();
        }

        let res = extract_text(
            "sample.docx",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            &buffer,
        )
        .unwrap();
        assert_eq!(
            res,
            "First paragraph\n\nSecond paragraph with multiple runs."
        );
    }

    #[test]
    fn test_extract_docx_corrupted() {
        let corrupted = b"this is not a zip file";
        let err = extract_text("sample.docx", "application/docx", corrupted).unwrap_err();
        match err {
            AppError::Validation(msg) => assert!(msg.contains("invalid or corrupted archive")),
            _ => panic!("unexpected error type"),
        }
    }

    #[test]
    fn test_extract_doc_binary_helpful_error() {
        let corrupted = b"binary doc content";
        let err = extract_text("legacy.doc", "application/msword", corrupted).unwrap_err();
        match err {
            AppError::Validation(msg) => {
                assert!(msg.contains("legacy binary .doc format is not supported"))
            }
            _ => panic!("unexpected error type"),
        }
    }

    #[test]
    fn test_extract_pdf_corrupted() {
        let corrupted = b"not a valid pdf";
        let err = extract_text("doc.pdf", "application/pdf", corrupted).unwrap_err();
        match err {
            AppError::Validation(msg) => assert!(msg.contains("failed to extract text from PDF")),
            _ => panic!("unexpected error type"),
        }
    }

    #[test]
    fn test_extract_pdf_valid() {
        let pdf_data = include_bytes!("../../../../../tests/fixtures/sample.pdf");
        let res = extract_text("sample.pdf", "application/pdf", pdf_data).unwrap();
        assert!(res.contains("Hello from Tidepool PDF test"));
    }

    #[test]
    fn test_extract_unsupported() {
        let data = b"binary data";
        let err = extract_text("image.png", "image/png", data).unwrap_err();
        match err {
            AppError::Validation(msg) => {
                assert!(msg.contains("is not supported for extraction yet"))
            }
            _ => panic!("unexpected error type"),
        }
    }
}
