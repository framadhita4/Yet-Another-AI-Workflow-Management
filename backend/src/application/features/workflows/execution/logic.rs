use std::cmp::Ordering;

use serde_json::{Map, Number, Value};

use crate::application::errors::app_error::AppError;

use super::graph::Node;
use super::{display, invalid, Variables};

pub(super) fn execute_condition(
    node: &Node,
    parameters: &Value,
    input: Value,
    scope: &Variables,
) -> Result<Map<String, Value>, AppError> {
    let conditions = parameters
        .as_array()
        .ok_or_else(|| invalid("Condition parameters must be an array"))?;

    for (index, condition) in conditions.iter().enumerate() {
        let is_else = condition["type"].as_str() == Some("else");
        if is_else || condition_matches(condition, &input, scope)? {
            let port = node
                .data
                .outputs
                .get(index)
                .map(|output| output.id.clone())
                .unwrap_or_else(|| {
                    if is_else {
                        "port_false".into()
                    } else {
                        "port_true".into()
                    }
                });
            let mut map = Map::new();
            map.insert(port.clone(), input.clone());
            if port == "port_if" {
                map.insert("port_true".into(), input.clone());
            } else if port == "port_true" {
                map.insert("port_if".into(), input.clone());
            } else if port == "port_else" {
                map.insert("port_false".into(), input.clone());
            } else if port == "port_false" {
                map.insert("port_else".into(), input.clone());
            }
            return Ok(map);
        }
    }

    Ok(Map::new())
}

pub(super) fn execute_loop(
    parameters: &Value,
    input: Value,
    scope: &Variables,
) -> Result<Map<String, Value>, AppError> {
    let items = match input {
        Value::Array(items) => items,
        Value::Object(mut object) => object
            .remove("items")
            .and_then(|items| items.as_array().cloned())
            .ok_or_else(|| {
                invalid("Loop input must be an array or an object with an items array")
            })?,
        _ => {
            return Err(invalid(
                "Loop input must be an array or an object with an items array",
            ))
        }
    };
    let max_iterations = parameters
        .get("maxIterations")
        .and_then(Value::as_u64)
        .unwrap_or(100);
    if max_iterations == 0 {
        return Err(invalid("Loop maxIterations must be greater than zero"));
    }
    let item_variable = parameters
        .get("itemVariable")
        .and_then(Value::as_str)
        .filter(|name| !name.trim().is_empty())
        .unwrap_or("item");
    let parallel = parameters
        .get("parallel")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    let termination = parameters.get("terminationCondition");

    let mut selected = Vec::new();
    for item in items.into_iter().take(max_iterations as usize) {
        selected.push(item.clone());
        if !parallel {
            if let Some(condition) = termination {
                let mut iteration_values = scope.0.clone();
                iteration_values.insert(item_variable.to_owned(), item.clone());
                if condition_matches(condition, &item, &Variables(iteration_values))? {
                    break;
                }
            }
        }
    }

    let value = Value::Array(selected);
    Ok(Map::from_iter([
        ("port_item".into(), value.clone()),
        ("port_done".into(), value),
    ]))
}

fn condition_matches(
    condition: &Value,
    input: &Value,
    scope: &Variables,
) -> Result<bool, AppError> {
    let rules = condition["rules"]
        .as_array()
        .ok_or_else(|| invalid("Condition rules must be an array"))?;
    if rules.is_empty() {
        return Ok(false);
    }

    let evaluate = |rule: &Value| evaluate_rule(rule, input, scope);
    if condition["matchType"].as_str() == Some("or") {
        for rule in rules {
            if evaluate(rule)? {
                return Ok(true);
            }
        }
        Ok(false)
    } else {
        for rule in rules {
            if !evaluate(rule)? {
                return Ok(false);
            }
        }
        Ok(true)
    }
}

fn evaluate_rule(rule: &Value, input: &Value, scope: &Variables) -> Result<bool, AppError> {
    let reference = rule["field"]["id"]
        .as_str()
        .or_else(|| rule["field"]["value"].as_str())
        .or_else(|| rule["field"]["name"].as_str())
        .or_else(|| rule["field"].as_str())
        .ok_or_else(|| invalid("A condition rule field is required"))?;
    let reference = reference
        .strip_prefix("@{")
        .and_then(|value| value.strip_suffix('}'))
        .unwrap_or(reference);
    let left = scope.get(reference).or_else(|_| match input {
        Value::Object(map) => {
            if let Some(val) = map.get(reference) {
                return Ok(val.clone());
            }
            if reference.contains('.') {
                let mut current = input;
                let mut found = true;
                for segment in reference.split('.') {
                    match current {
                        Value::Object(obj) => {
                            if let Some(next) = obj.get(segment) {
                                current = next;
                            } else {
                                found = false;
                                break;
                            }
                        }
                        _ => {
                            found = false;
                            break;
                        }
                    }
                }
                if found {
                    return Ok(current.clone());
                }
            }
            if reference == "chat.message" || reference == "message" {
                if let Some(val) = map.get("message").or_else(|| map.get("response")) {
                    return Ok(val.clone());
                }
            }
            if reference == "response" {
                if let Some(val) = map.get("response").or_else(|| map.get("message")) {
                    return Ok(val.clone());
                }
            }
            if reference == "data" || reference == "input" || reference.is_empty() {
                return Ok(input.clone());
            }
            Err(invalid(format!(
                "Condition field '{reference}' not found in scope or input"
            )))
        }
        _ if reference == "data"
            || reference == "input"
            || reference == "chat.message"
            || reference == "message"
            || reference == "response"
            || reference.is_empty() =>
        {
            Ok(input.clone())
        }
        _ => Err(invalid(format!(
            "Condition field '{reference}' not found in scope or input"
        ))),
    })?;
    let operator = rule["operator"]
        .as_str()
        .ok_or_else(|| invalid("A condition rule operator is required"))?;
    let right = coerce_comparison_value(rule.get("value").unwrap_or(&Value::Null), &left);

    match operator {
        "eq" => Ok(values_equal(&left, &right)),
        "neq" => Ok(!values_equal(&left, &right)),
        "gt" => Ok(compare(&left, &right) == Some(Ordering::Greater)),
        "gte" => Ok(matches!(
            compare(&left, &right),
            Some(Ordering::Greater | Ordering::Equal)
        )),
        "lt" => Ok(compare(&left, &right) == Some(Ordering::Less)),
        "lte" => Ok(matches!(
            compare(&left, &right),
            Some(Ordering::Less | Ordering::Equal)
        )),
        "contains" => Ok(contains(&left, &right)),
        "not_contains" => Ok(!contains(&left, &right)),
        "starts_with" => Ok(left
            .as_str()
            .zip(right.as_str())
            .is_some_and(|(left, right)| left.starts_with(right))),
        "ends_with" => Ok(left
            .as_str()
            .zip(right.as_str())
            .is_some_and(|(left, right)| left.ends_with(right))),
        "is_empty" => Ok(is_empty(&left)),
        "is_not_empty" => Ok(!is_empty(&left)),
        _ => Err(invalid(format!(
            "Unsupported condition operator: {operator}"
        ))),
    }
}

fn values_equal(left: &Value, right: &Value) -> bool {
    match (left, right) {
        (Value::Number(left), Value::Number(right)) => left.as_f64() == right.as_f64(),
        _ => left == right,
    }
}

fn coerce_comparison_value(value: &Value, left: &Value) -> Value {
    let Some(text) = value.as_str() else {
        return value.clone();
    };
    match left {
        Value::Bool(_) => text
            .parse()
            .map(Value::Bool)
            .unwrap_or_else(|_| value.clone()),
        Value::Number(_) => text
            .parse::<f64>()
            .ok()
            .and_then(Number::from_f64)
            .map(Value::Number)
            .unwrap_or_else(|| value.clone()),
        Value::Null if text == "null" => Value::Null,
        Value::Array(_) | Value::Object(_) => {
            serde_json::from_str(text).unwrap_or_else(|_| value.clone())
        }
        _ => value.clone(),
    }
}

fn compare(left: &Value, right: &Value) -> Option<Ordering> {
    match (left, right) {
        (Value::Number(left), Value::Number(right)) => left.as_f64()?.partial_cmp(&right.as_f64()?),
        (Value::String(left), Value::String(right)) => Some(left.cmp(right)),
        _ => None,
    }
}

fn contains(value: &Value, expected: &Value) -> bool {
    match value {
        Value::String(value) => value.contains(&display(expected)),
        Value::Array(values) => values.contains(expected),
        Value::Object(values) => expected
            .as_str()
            .is_some_and(|key| values.contains_key(key)),
        _ => false,
    }
}

fn is_empty(value: &Value) -> bool {
    match value {
        Value::Null => true,
        Value::String(value) => value.is_empty(),
        Value::Array(values) => values.is_empty(),
        Value::Object(values) => values.is_empty(),
        _ => false,
    }
}
