-- =============================================================================
-- Tidepool / YAWM - Seeder: Comprehensive Node Types Test Workflow
-- =============================================================================
-- This seeder creates:
-- 1. An App named 'All Node Types Test Suite'
-- 2. An AppWorkflow with all 14 node types and valid connecting edges
--
-- Deterministic UUIDs:
-- App UUID:      a1111111-1111-1111-1111-111111111111
-- Workflow UUID: b2222222-2222-2222-2222-222222222222
-- =============================================================================

-- 1. Insert or update the App
INSERT INTO apps (
    uuid,
    name,
    description,
    icon,
    app_type,
    created_at,
    created_by
)
VALUES (
    'a1111111-1111-1111-1111-111111111111'::uuid,
    'All Node Types Test Suite',
    'Test app containing a complete orchestration workflow testing all 14 node types.',
    'Layers',
    'workflow',
    NOW(),
    'system'
)
ON CONFLICT (uuid) DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    app_type = EXCLUDED.app_type,
    updated_at = NOW(),
    updated_by = 'system';

-- 2. Insert or update the AppWorkflow
INSERT INTO app_workflows (
    uuid,
    app_uuid,
    name,
    description,
    icon,
    version,
    nodes,
    edges,
    created_at,
    created_by
)
VALUES (
    'b2222222-2222-2222-2222-222222222222'::uuid,
    'a1111111-1111-1111-1111-111111111111'::uuid,
    'All Node Types Pipeline',
    'End-to-end test workflow connecting all triggers, processors, logic, and utility nodes.',
    'Layers',
    1,
    $nodes$
    [
      {
        "id": "node_manual_trigger",
        "type": "manual_trigger",
        "position": { "x": 60, "y": 80 },
        "data": {
          "id": "node_manual_trigger",
          "type": "manual_trigger",
          "label": "Manual Start",
          "inputs": [],
          "outputs": [
            { "id": "port_out", "label": "output", "dataType": "json" }
          ],
          "parameters": {
            "inputVariables": [
              {
                "name": "targetUrl",
                "type": "string",
                "required": true,
                "defaultValue": "https://example.com/article"
              }
            ]
          }
        }
      },
      {
        "id": "node_chat_trigger",
        "type": "chat_trigger",
        "position": { "x": 60, "y": 240 },
        "data": {
          "id": "node_chat_trigger",
          "type": "chat_trigger",
          "label": "Chat Trigger",
          "inputs": [],
          "outputs": [
            { "id": "port_message", "label": "chat.message", "dataType": "string" }
          ],
          "parameters": {
            "memory": { "enabled": true, "maxMessages": 10 }
          }
        }
      },
      {
        "id": "node_webhook_trigger",
        "type": "webhook_trigger",
        "position": { "x": 60, "y": 400 },
        "data": {
          "id": "node_webhook_trigger",
          "type": "webhook_trigger",
          "label": "Webhook Ingest",
          "inputs": [],
          "outputs": [
            { "id": "port_payload", "label": "payload", "dataType": "json" }
          ],
          "parameters": {
            "webhookUrl": "https://api.yawm.dev/webhooks/test",
            "method": "POST"
          }
        }
      },
      {
        "id": "node_docs_extractor",
        "type": "docs_extractor",
        "position": { "x": 360, "y": 80 },
        "data": {
          "id": "node_docs_extractor",
          "type": "docs_extractor",
          "label": "Docs Extractor",
          "inputs": [
            { "id": "port_in", "label": "source", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_content", "label": "content", "dataType": "string" },
            { "id": "port_metadata", "label": "metadata", "dataType": "json" },
            { "id": "port_chunks", "label": "chunks", "dataType": "json" }
          ],
          "parameters": {
            "sources": [
              { "type": "url", "value": "https://example.com/docs" }
            ],
            "outputFormat": "markdown",
            "chunking": true,
            "chunkSize": 512,
            "chunkOverlap": 64,
            "extractMetadata": true,
            "contentSelector": "article"
          }
        }
      },
      {
        "id": "node_code_executor",
        "type": "code_executor",
        "position": { "x": 660, "y": 80 },
        "data": {
          "id": "node_code_executor",
          "type": "code_executor",
          "label": "Sanitize & Parse",
          "inputs": [
            { "id": "port_in", "label": "data", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_out", "label": "output", "dataType": "json" }
          ],
          "parameters": {
            "language": "python3",
            "code": "def main():\n    return {\n        'items': ['section_1', 'section_2', 'section_3'],\n        'status': 'clean'\n    }\n",
            "inputVars": [],
            "outputVars": [
              { "name": "items", "dataType": "array_string" },
              { "name": "status", "dataType": "string" }
            ],
            "retryOnFailure": false,
            "errorHandling": "stop"
          }
        }
      },
      {
        "id": "node_loop",
        "type": "loop",
        "position": { "x": 960, "y": 80 },
        "data": {
          "id": "node_loop",
          "type": "loop",
          "label": "Item Iterator",
          "inputs": [
            { "id": "port_array", "label": "array", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_item", "label": "item", "dataType": "json" },
            { "id": "port_done", "label": "done", "dataType": "json" }
          ],
          "parameters": {
            "itemVariable": "chunk",
            "maxIterations": 10,
            "parallel": false
          }
        }
      },
      {
        "id": "node_knowledge_base",
        "type": "knowledge_base",
        "position": { "x": 960, "y": 280 },
        "data": {
          "id": "node_knowledge_base",
          "type": "knowledge_base",
          "label": "Documentation RAG",
          "inputs": [],
          "outputs": [
            { "id": "port_context", "label": "context", "dataType": "json" }
          ],
          "parameters": {
            "collectionId": "col_knowledge_1",
            "collectionName": "Documentation Embeddings",
            "topK": 4,
            "similarityThreshold": 0.75
          }
        }
      },
      {
        "id": "node_plugin",
        "type": "plugin_node",
        "position": { "x": 960, "y": 420 },
        "data": {
          "id": "node_plugin",
          "type": "plugin_node",
          "label": "Web Scraper Plugin",
          "inputs": [],
          "outputs": [
            { "id": "port_tools", "label": "tools", "dataType": "json" }
          ],
          "parameters": {
            "pluginId": "tidepool-web-scraper",
            "action": "fetch_page"
          }
        }
      },
      {
        "id": "node_llm",
        "type": "llm_processor",
        "position": { "x": 1260, "y": 140 },
        "data": {
          "id": "node_llm",
          "type": "llm_processor",
          "label": "LLM Synthesizer",
          "inputs": [
            { "id": "port_prompt", "label": "Prompt", "dataType": "json" },
            { "id": "port_context", "label": "Knowledge Base (RAG)", "dataType": "json" },
            { "id": "port_tools", "label": "Tools", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_response", "label": "response", "dataType": "json" }
          ],
          "parameters": {
            "provider": "yawm:openai",
            "model": "gpt-4o-mini",
            "temperature": 0.3,
            "maxTokens": 1024,
            "topP": 1.0,
            "frequencyPenalty": 0.0,
            "presencePenalty": 0.0,
            "responseFormat": "text",
            "systemPrompt": "You are a research assistant synthesizing extracted content.",
            "prompt": "@{node_loop:port_done}"
          }
        }
      },
      {
        "id": "node_delay",
        "type": "delay",
        "position": { "x": 1560, "y": 140 },
        "data": {
          "id": "node_delay",
          "type": "delay",
          "label": "Rate Limit Delay",
          "inputs": [
            { "id": "port_in", "label": "input", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_out", "label": "output", "dataType": "json" }
          ],
          "parameters": {
            "duration": 500,
            "unit": "ms"
          }
        }
      },
      {
        "id": "node_condition",
        "type": "condition",
        "position": { "x": 1860, "y": 120 },
        "data": {
          "id": "node_condition",
          "type": "condition",
          "label": "Evaluate Output",
          "inputs": [
            { "id": "port_in", "label": "data", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_if", "label": "if", "dataType": "json" },
            { "id": "port_else", "label": "else", "dataType": "json" }
          ],
          "parameters": [
            {
              "type": "if",
              "matchType": "and",
              "rules": [
                {
                  "field": { "label": "Status", "value": "status" },
                  "operator": "eq",
                  "value": "clean"
                }
              ]
            },
            {
              "type": "else",
              "matchType": "and",
              "rules": []
            }
          ]
        }
      },
      {
        "id": "node_response",
        "type": "response",
        "position": { "x": 2180, "y": 60 },
        "data": {
          "id": "node_response",
          "type": "response",
          "label": "Final HTTP Response",
          "inputs": [
            { "id": "port_in", "label": "response", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_response", "label": "response", "dataType": "json" }
          ],
          "parameters": {
            "response": "@{node_llm:port_response}",
            "statusCode": 200,
            "format": "text"
          }
        }
      },
      {
        "id": "node_sub_workflow",
        "type": "sub_workflow",
        "position": { "x": 2180, "y": 240 },
        "data": {
          "id": "node_sub_workflow",
          "type": "sub_workflow",
          "label": "Fallback Pipeline",
          "inputs": [
            { "id": "port_in", "label": "input", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_out", "label": "output", "dataType": "json" }
          ],
          "parameters": {
            "workflowId": "sub_wf_fallback",
            "workflowName": "Error Recovery Workflow",
            "inheritContext": true
          }
        }
      },
      {
        "id": "node_error_handler",
        "type": "error_handler",
        "position": { "x": 2180, "y": 400 },
        "data": {
          "id": "node_error_handler",
          "type": "error_handler",
          "label": "Global Error Trap",
          "inputs": [
            { "id": "port_error", "label": "error", "dataType": "json" }
          ],
          "outputs": [
            { "id": "port_handled", "label": "handled", "dataType": "json" }
          ],
          "parameters": {
            "scope": "workflow",
            "retryCount": 2,
            "retryDelay": 1000
          }
        }
      }
    ]
    $nodes$::jsonb,
    $edges$
    [
      {
        "id": "edge_manual_to_extractor",
        "source": "node_manual_trigger",
        "target": "node_docs_extractor",
        "sourceHandle": "port_out",
        "targetHandle": "port_in",
        "type": "workflow",
        "data": { "sourcePortId": "port_out", "targetPortId": "port_in" }
      },
      {
        "id": "edge_extractor_to_code",
        "source": "node_docs_extractor",
        "target": "node_code_executor",
        "sourceHandle": "port_content",
        "targetHandle": "port_in",
        "type": "workflow",
        "data": { "sourcePortId": "port_content", "targetPortId": "port_in" }
      },
      {
        "id": "edge_code_to_loop",
        "source": "node_code_executor",
        "target": "node_loop",
        "sourceHandle": "port_out",
        "targetHandle": "port_array",
        "type": "workflow",
        "data": { "sourcePortId": "port_out", "targetPortId": "port_array" }
      },
      {
        "id": "edge_loop_to_llm_prompt",
        "source": "node_loop",
        "target": "node_llm",
        "sourceHandle": "port_done",
        "targetHandle": "port_prompt",
        "type": "workflow",
        "data": { "sourcePortId": "port_done", "targetPortId": "port_prompt" }
      },
      {
        "id": "edge_kb_to_llm_context",
        "source": "node_knowledge_base",
        "target": "node_llm",
        "sourceHandle": "port_context",
        "targetHandle": "port_context",
        "type": "workflow",
        "data": { "sourcePortId": "port_context", "targetPortId": "port_context" }
      },
      {
        "id": "edge_plugin_to_llm_tools",
        "source": "node_plugin",
        "target": "node_llm",
        "sourceHandle": "port_tools",
        "targetHandle": "port_tools",
        "type": "workflow",
        "data": { "sourcePortId": "port_tools", "targetPortId": "port_tools" }
      },
      {
        "id": "edge_llm_to_delay",
        "source": "node_llm",
        "target": "node_delay",
        "sourceHandle": "port_response",
        "targetHandle": "port_in",
        "type": "workflow",
        "data": { "sourcePortId": "port_response", "targetPortId": "port_in" }
      },
      {
        "id": "edge_delay_to_condition",
        "source": "node_delay",
        "target": "node_condition",
        "sourceHandle": "port_out",
        "targetHandle": "port_in",
        "type": "workflow",
        "data": { "sourcePortId": "port_out", "targetPortId": "port_in" }
      },
      {
        "id": "edge_condition_to_response",
        "source": "node_condition",
        "target": "node_response",
        "sourceHandle": "port_if",
        "targetHandle": "port_in",
        "type": "workflow",
        "data": { "sourcePortId": "port_if", "targetPortId": "port_in" }
      },
      {
        "id": "edge_condition_to_subworkflow",
        "source": "node_condition",
        "target": "node_sub_workflow",
        "sourceHandle": "port_else",
        "targetHandle": "port_in",
        "type": "workflow",
        "data": { "sourcePortId": "port_else", "targetPortId": "port_in" }
      }
    ]
    $edges$::jsonb,
    NOW(),
    'system'
)
ON CONFLICT (uuid) DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    version = EXCLUDED.version,
    nodes = EXCLUDED.nodes,
    edges = EXCLUDED.edges,
    updated_at = NOW(),
    updated_by = 'system';
