use std::collections::HashMap;

use serde_json::Value;

use crate::application::errors::app_error::AppError;

/// Per-node scope contains trigger context and completed ancestor outputs only.
pub(super) struct Variables(pub HashMap<String, Value>);

impl Variables {
    pub fn get(&self, reference: &str) -> Result<Value, AppError> {
        // Longest matching root also allows node and port IDs containing dots.
        let (root, mut value) = self
            .0
            .iter()
            .filter(|(key, _)| {
                reference == key.as_str()
                    || reference
                        .strip_prefix(key.as_str())
                        .is_some_and(|s| s.starts_with('.'))
            })
            .max_by_key(|(key, _)| key.len())
            .ok_or_else(|| missing(reference))?;
        if reference.len() > root.len() {
            for segment in reference[root.len() + 1..].split('.') {
                value = match value {
                    Value::Object(object) => object.get(segment),
                    Value::Array(array) => segment.parse::<usize>().ok().and_then(|i| array.get(i)),
                    _ => None,
                }
                .ok_or_else(|| missing(reference))?;
            }
        }
        Ok(value.clone())
    }

    pub fn resolve(&self, value: &Value) -> Result<Value, AppError> {
        match value {
            Value::String(text) => self.resolve_text(text),
            Value::Array(values) => values.iter().map(|v| self.resolve(v)).collect(),
            Value::Object(values) => values
                .iter()
                .map(|(key, value)| Ok((key.clone(), self.resolve(value)?)))
                .collect::<Result<serde_json::Map<_, _>, AppError>>()
                .map(Value::Object),
            _ => Ok(value.clone()),
        }
    }

    fn resolve_text(&self, text: &str) -> Result<Value, AppError> {
        let mut remaining = text;
        let mut result = String::new();
        while let Some(start) = remaining.find("@{") {
            result.push_str(&remaining[..start]);
            let token = &remaining[start + 2..];
            let end = token.find('}').ok_or_else(|| {
                AppError::Validation("Unclosed workflow variable reference".into())
            })?;
            let value = self.get(token[..end].trim())?;
            // Preserve JSON types for a standalone variable token.
            if start == 0 && remaining.len() == text.len() && end + 3 == text.len() {
                return Ok(value);
            }
            result.push_str(&display(&value));
            remaining = &token[end + 1..];
        }
        result.push_str(remaining);
        Ok(Value::String(result))
    }
}

pub(super) fn display(value: &Value) -> String {
    value
        .as_str()
        .map(str::to_owned)
        .unwrap_or_else(|| value.to_string())
}

fn missing(reference: &str) -> AppError {
    AppError::Validation(format!("Workflow variable is unavailable: {reference}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn preserves_types_and_resolves_nested_templates() {
        let vars = Variables(HashMap::from([
            (
                "inputs".into(),
                json!({"count":0,"enabled":false,"empty":null}),
            ),
            ("node_a:port_out".into(), json!({"items":[{"name":"Ada"}]})),
        ]));
        assert_eq!(
            vars.resolve(&json!({
                "count":"@{inputs.count}", "flags":["@{inputs.enabled}","@{inputs.empty}"],
                "greeting":"Hello @{node_a:port_out.items.0.name}: @{inputs.count}",
                "object":"@{node_a:port_out}"
            }))
            .unwrap(),
            json!({
                "count":0, "flags":[false,null], "greeting":"Hello Ada: 0",
                "object":{"items":[{"name":"Ada"}]}
            })
        );
        for reference in ["@{unknown}", "@{inputs.missing}", "@{inputs.count"] {
            assert!(vars.resolve(&json!(reference)).is_err());
        }
    }

    #[test]
    fn does_not_interpret_tokens_in_user_data() {
        let vars = Variables(HashMap::from([(
            "inputs".into(),
            json!({"text":"@{secret}"}),
        )]));
        assert_eq!(
            vars.resolve(&json!("Say @{inputs.text}")).unwrap(),
            json!("Say @{secret}")
        );
    }
}
