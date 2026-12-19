use std::borrow::Cow;

use crate::application::features::knowledge::chunking::text_utils::normalize_line_endings;

/// Hierarchy from largest context break to smallest. An empty separator means
/// no suitable structural boundary remains, so the splitter uses the hard size limit.
const SEPARATORS: &[&str] = &["\n\n", "\n", ". ", " ", ""];

fn default_separators_vec() -> Vec<String> {
    SEPARATORS.iter().map(|s| (*s).to_string()).collect()
}

pub fn chunk_recursive(
    text: &str,
    max_len: usize,
    overlap: usize,
    separators: &[String],
) -> Vec<String> {
    if max_len == 0 {
        return Vec::new();
    }

    let seps: Cow<[String]> = if separators.is_empty() {
        Cow::Owned(default_separators_vec())
    } else {
        Cow::Borrowed(separators)
    };
    let normalized = normalize_line_endings(text);
    let characters: Vec<char> = normalized.chars().collect();
    let mut chunks = Vec::new();
    let mut start = 0;
    let effective_overlap = overlap.min(max_len.saturating_sub(1));

    while start < characters.len() {
        let hard_end = (start + max_len).min(characters.len());
        let end = if hard_end == characters.len() {
            hard_end
        } else {
            preferred_boundary(&characters, start, hard_end, seps.as_ref()).unwrap_or(hard_end)
        };
        let chunk: String = characters[start..end].iter().collect();
        let chunk = chunk.trim();
        if !chunk.is_empty() {
            chunks.push(chunk.to_string());
        }
        if end == characters.len() {
            break;
        }
        start = end.saturating_sub(effective_overlap).max(start + 1);
    }

    chunks
}

fn preferred_boundary(
    characters: &[char],
    start: usize,
    hard_end: usize,
    separators: &[String],
) -> Option<usize> {
    let window: String = characters[start..hard_end].iter().collect();
    for separator in separators {
        if separator.is_empty() {
            return None;
        }
        if let Some(byte_position) = window.rfind(separator) {
            let boundary = window[..byte_position + separator.len()].chars().count();
            if boundary > 0 {
                return Some(start + boundary);
            }
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::chunk_recursive;

    #[test]
    fn recursive_prefers_higher_level_separators() {
        let chunks = chunk_recursive(
            "First paragraph.\n\nSecond paragraph is longer. Third sentence.",
            40,
            0,
            &[],
        );

        assert_eq!(chunks[0], "First paragraph.");
        assert!(chunks.iter().all(|chunk| chunk.chars().count() <= 40));
        assert!(chunks.join(" ").contains("Second paragraph"));
    }

    #[test]
    fn recursive_empty_separator_falls_back_to_bounded_chunks_with_overlap() {
        let separators = vec![String::new()];
        let chunks = chunk_recursive("abcdefghijklmnopqrstuvwxyz", 10, 4, &separators);

        assert_eq!(
            chunks,
            vec!["abcdefghij", "ghijklmnop", "mnopqrstuv", "stuvwxyz"]
        );
    }
}
