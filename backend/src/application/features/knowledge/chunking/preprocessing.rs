pub fn preprocess_text(
    text: &str,
    replace_consecutive_spaces: bool,
    remove_urls_and_emails: bool,
    preserve_structure: bool,
) -> String {
    let filtered = if remove_urls_and_emails {
        text.lines()
            .map(|line| {
                line.split_whitespace()
                    .filter(|token| !looks_like_url_or_email(token))
                    .collect::<Vec<_>>()
                    .join(" ")
            })
            .collect::<Vec<_>>()
            .join("\n")
    } else {
        text.to_string()
    };
    if !replace_consecutive_spaces {
        return filtered;
    }
    if preserve_structure {
        collapse_preserving_structure(&filtered)
    } else {
        collapse_spaces(&filtered)
    }
}

fn collapse_spaces(text: &str) -> String {
    let mut output = String::with_capacity(text.len());
    let mut whitespace = false;
    let mut newlines = 0;
    for character in text.chars() {
        if character.is_whitespace() {
            newlines += usize::from(character == '\n' || character == '\r');
            whitespace = true;
        } else {
            if whitespace && !output.is_empty() {
                output.push_str(if newlines >= 2 {
                    "\n\n"
                } else if newlines == 1 {
                    "\n"
                } else {
                    " "
                });
            }
            output.push(character);
            whitespace = false;
            newlines = 0;
        }
    }
    output
}

fn collapse_preserving_structure(text: &str) -> String {
    let mut output = String::with_capacity(text.len());
    let mut previous_blank = false;
    for line in text.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            if !previous_blank && !output.is_empty() {
                output.push('\n');
            }
            previous_blank = true;
            continue;
        }
        previous_blank = false;
        if is_markdown_structural(line) {
            if !output.is_empty() && !output.ends_with('\n') {
                output.push('\n');
            }
            output.push_str(collapse_inline_whitespace(line).trim());
            output.push('\n');
        } else {
            if !output.is_empty() && !output.ends_with('\n') && !output.ends_with(' ') {
                output.push(' ');
            }
            output.push_str(&collapse_inline_whitespace(trimmed));
        }
    }
    output.trim_end().to_string()
}

fn is_markdown_structural(line: &str) -> bool {
    let trimmed = line.trim_start();
    trimmed.starts_with('#')
        || trimmed.starts_with('|')
        || trimmed.starts_with("---")
        || trimmed.starts_with("===")
        || trimmed.starts_with("- ")
        || trimmed.starts_with("* ")
        || trimmed.starts_with("+ ")
        || (trimmed
            .bytes()
            .next()
            .is_some_and(|byte| byte.is_ascii_digit())
            && trimmed.contains(". "))
}

fn collapse_inline_whitespace(line: &str) -> String {
    let mut output = String::with_capacity(line.len());
    let mut previous_whitespace = false;
    for character in line.chars() {
        if character == ' ' || character == '\t' {
            if !previous_whitespace {
                output.push(' ');
            }
            previous_whitespace = true;
        } else {
            output.push(character);
            previous_whitespace = false;
        }
    }
    output
}

fn looks_like_url_or_email(token: &str) -> bool {
    let normalized = token.trim_matches(|character: char| character.is_ascii_punctuation());
    normalized.starts_with("http://")
        || normalized.starts_with("https://")
        || normalized.starts_with("www.")
        || (normalized.contains('@') && normalized.contains('.'))
}

#[cfg(test)]
mod tests {
    use super::preprocess_text;

    #[test]
    fn applies_all_preprocessing_options_deterministically() {
        let text = "#  Title\n\nContact test@example.com   at https://example.com\n-  item";

        assert_eq!(
            preprocess_text(text, true, true, true),
            "# Title\n\nContact at\n- item"
        );
    }
}
