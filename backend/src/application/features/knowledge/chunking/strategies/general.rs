use crate::application::features::knowledge::chunking::text_utils::{
    decode_delimiter, normalize_line_endings,
};

pub fn chunk_general(text: &str, max_len: usize, overlap: usize, delimiter: &str) -> Vec<String> {
    if max_len == 0 {
        return Vec::new();
    }

    let separator = decode_delimiter(delimiter);
    let normalized = normalize_line_endings(text);

    let splits: Vec<&str> = normalized
        .split(separator.as_str())
        .filter(|p| !p.trim().is_empty())
        .collect();

    let mut parts: Vec<String> = Vec::new();

    for split in splits {
        let trimmed = split.trim();
        if trimmed.is_empty() {
            continue;
        }
        split_oversized(trimmed, max_len, overlap, &mut parts);
    }

    parts
}

pub(super) fn split_oversized(text: &str, max_len: usize, overlap: usize, parts: &mut Vec<String>) {
    if max_len == 0 {
        return;
    }

    let characters: Vec<char> = text.chars().collect();
    let mut start = 0;
    let effective_overlap = overlap.min(max_len.saturating_sub(1));

    while start < characters.len() {
        let hard_end = (start + max_len).min(characters.len());
        let end = if hard_end == characters.len() {
            hard_end
        } else {
            characters[start..hard_end]
                .iter()
                .rposition(|character| character.is_whitespace())
                .map(|relative| start + relative)
                .filter(|candidate| *candidate > start)
                .unwrap_or(hard_end)
        };
        let chunk: String = characters[start..end].iter().collect();
        let chunk = chunk.trim();
        if !chunk.is_empty() {
            parts.push(chunk.to_string());
        }

        if end == characters.len() {
            break;
        }
        start = end.saturating_sub(effective_overlap).max(start + 1);
    }
}

#[cfg(test)]
mod tests {
    use super::chunk_general;

    #[test]
    fn general_splits_on_delimiter() {
        assert_eq!(
            chunk_general("first paragraph\nsecond paragraph", 100, 10, "\\n"),
            vec!["first paragraph", "second paragraph"]
        );
    }

    #[test]
    fn general_enforces_max_length_and_reuses_overlap() {
        let chunks = chunk_general("abcdefghijklmnopqrstuvwxyz", 10, 4, "\\n");

        assert_eq!(
            chunks,
            vec!["abcdefghij", "ghijklmnop", "mnopqrstuv", "stuvwxyz"]
        );
        assert!(chunks.iter().all(|chunk| chunk.chars().count() <= 10));
    }
}
