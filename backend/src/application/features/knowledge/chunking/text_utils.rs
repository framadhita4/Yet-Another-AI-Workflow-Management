pub fn normalize_line_endings(text: &str) -> String {
    text.replace("\r\n", "\n").replace('\r', "\n")
}

pub fn decode_delimiter(delimiter: &str) -> String {
    delimiter.replace("\\n", "\n").replace("\\t", "\t")
}

/// Decodes `\n` / `\t` escape sequences in a single separator token (no empty-string substitution).
pub fn decode_separator_escapes(s: &str) -> String {
    s.replace("\\n", "\n").replace("\\t", "\t")
}
