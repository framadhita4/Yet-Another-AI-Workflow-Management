use super::recursive::chunk_recursive;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParentChildGroup {
    pub parent: String,
    pub children: Vec<String>,
}

pub fn chunk_parent_child(
    text: &str,
    parent_chunk_size: usize,
    parent_overlap: usize,
    child_chunk_size: usize,
    child_overlap: usize,
    separators: &[String],
) -> Vec<ParentChildGroup> {
    if parent_chunk_size == 0 || child_chunk_size == 0 {
        return Vec::new();
    }

    let parents = chunk_recursive(text, parent_chunk_size, parent_overlap, separators);

    parents
        .into_iter()
        .map(|parent| {
            let children = chunk_recursive(&parent, child_chunk_size, child_overlap, separators);
            ParentChildGroup { parent, children }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::chunk_parent_child;

    #[test]
    fn parent_child_applies_independent_size_limits() {
        let groups = chunk_parent_child(
            "abcdefghijklmnopqrstuvwxyz0123456789",
            20,
            4,
            8,
            2,
            &[String::new()],
        );

        assert!(groups.len() > 1);
        assert!(groups
            .iter()
            .all(|group| group.parent.chars().count() <= 20));
        assert!(groups.iter().all(|group| !group.children.is_empty()));
        assert!(groups
            .iter()
            .flat_map(|group| &group.children)
            .all(|child| { child.chars().count() <= 8 }));
    }
}
