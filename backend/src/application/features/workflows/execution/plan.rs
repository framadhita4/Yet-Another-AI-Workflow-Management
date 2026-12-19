use std::collections::{HashMap, HashSet, VecDeque};

use crate::application::errors::app_error::AppError;

use super::graph::{Edge, Node};
use super::{invalid, ExecutionPlan};

impl ExecutionPlan {
    pub fn compile(request: super::WorkflowExecuteRequest) -> Result<Self, AppError> {
        let trigger = super::validate_trigger(&request)?;
        let nodes: Vec<Node> = serde_json::from_value(request.nodes.clone().unwrap())
            .map_err(|e| invalid(format!("Invalid workflow nodes: {e}")))?;
        let edges: Vec<Edge> = serde_json::from_value(request.edges.clone().unwrap())
            .map_err(|e| invalid(format!("Invalid workflow edges: {e}")))?;

        let mut by_id = HashMap::new();
        for node in &nodes {
            if node.id.trim().is_empty() || by_id.insert(node.id.clone(), node.clone()).is_some() {
                return Err(invalid("Workflow node IDs must be nonempty and unique"));
            }
        }
        for edge in &edges {
            if !by_id.contains_key(&edge.source) || !by_id.contains_key(&edge.target) {
                return Err(invalid("Workflow connection references a missing node"));
            }
        }

        let mut reachable = HashSet::new();
        let mut pending = VecDeque::from([trigger.clone()]);
        while let Some(id) = pending.pop_front() {
            if !reachable.insert(id.clone()) {
                continue;
            }
            if id != trigger && by_id[&id].data.kind.ends_with("_trigger") {
                return Err(invalid("A workflow branch cannot enter another trigger"));
            }
            for edge in edges.iter().filter(|edge| edge.source == id) {
                pending.push_back(edge.target.clone());
            }
        }

        // Auxiliary nodes (e.g. knowledge_base, plugin_node) feeding into reachable nodes:
        let mut aux_pending: VecDeque<_> = reachable.iter().cloned().collect();
        while let Some(target_id) = aux_pending.pop_front() {
            for edge in &edges {
                if edge.target == target_id && !reachable.contains(&edge.source) {
                    let source_node = &by_id[&edge.source];
                    if !source_node.data.kind.ends_with("_trigger") {
                        reachable.insert(edge.source.clone());
                        aux_pending.push_back(edge.source.clone());
                    }
                }
            }
        }

        if reachable.len() < 2 {
            return Err(invalid(
                "Connect the trigger to a downstream node before executing",
            ));
        }

        for id in &reachable {
            let node = &by_id[id];
            if ![
                "manual_trigger",
                "chat_trigger",
                "webhook_trigger",
                "delay",
                "llm_processor",
                "knowledge_base",
                "plugin_node",
                "code_executor",
                "docs_extractor",
                "condition",
                "loop",
                "sub_workflow",
                "error_handler",
                "response",
            ]
            .contains(&node.data.kind.as_str())
            {
                return Err(invalid(format!(
                    "Node {id}: execution is not supported for {}",
                    node.data.kind
                )));
            }
        }

        let edges: Vec<_> = edges
            .into_iter()
            .filter(|edge| reachable.contains(&edge.target))
            .collect();
        let mut bound_inputs = HashSet::new();
        for edge in &edges {
            if !reachable.contains(&edge.source) {
                return Err(invalid(format!(
                    "Node {} depends on an inactive trigger branch",
                    edge.target
                )));
            }
            let source = &by_id[&edge.source];
            let target = &by_id[&edge.target];
            if !source.has_output_port(edge.source_port(source)) {
                return Err(invalid(format!(
                    "Unknown output port on node {}",
                    source.id
                )));
            }
            let target_port = edge.target_port(target);
            let allowed = match target.data.kind.as_str() {
                "llm_processor" => {
                    ["port_prompt", "port_context", "port_tools", "port_in"].as_slice()
                }
                "loop" => ["port_array", "port_in"].as_slice(),
                "error_handler" => ["port_error", "port_in"].as_slice(),
                "docs_extractor" => ["port_in", "port_source"].as_slice(),
                _ => ["port_in"].as_slice(),
            };
            if !allowed.contains(&target_port)
                && !target
                    .data
                    .inputs
                    .iter()
                    .any(|input| input.id == target_port)
            {
                return Err(invalid(format!(
                    "Unsupported input port on node {}: {target_port}",
                    target.id
                )));
            }
            if !bound_inputs.insert((target.id.clone(), target_port.to_owned())) {
                return Err(invalid(format!(
                    "Multiple connections to {}:{target_port}",
                    target.id
                )));
            }
        }

        let mut order = Vec::new();
        let mut ancestors: HashMap<String, HashSet<String>> = HashMap::new();
        while order.len() < reachable.len() {
            let next = nodes
                .iter()
                .find(|node| {
                    reachable.contains(&node.id)
                        && !ancestors.contains_key(&node.id)
                        && edges
                            .iter()
                            .filter(|edge| edge.target == node.id)
                            .all(|edge| ancestors.contains_key(&edge.source))
                })
                .ok_or_else(|| invalid("Workflow contains a cycle"))?;
            let mut parents = HashSet::new();
            for edge in edges.iter().filter(|edge| edge.target == next.id) {
                parents.insert(edge.source.clone());
                parents.extend(ancestors[&edge.source].iter().cloned());
            }
            ancestors.insert(next.id.clone(), parents);
            order.push(next.id.clone());
        }

        Ok(Self {
            request,
            nodes: by_id,
            edges,
            order,
            ancestors,
        })
    }

    pub fn llm_providers(&self) -> Vec<&str> {
        self.order
            .iter()
            .filter_map(|id| {
                let node = &self.nodes[id];
                (node.data.kind == "llm_processor")
                    .then(|| node.data.parameters["provider"].as_str().unwrap_or(""))
            })
            .collect()
    }
}
