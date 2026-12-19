---
trigger: glob
description: "Rules for LLM Orchestration Integration and Provider-Agnostic SDK"
globs: backend/src/**/*.rs
---

- **Purpose**: Maintain a modular, provider-agnostic SDK for LLM integration to decouple orchestration logic from specific model providers (e.g., OpenAI, Anthropic, Gemini).
- **Domain**: Define orchestration traits (e.g., Chat, RAG, Tool Calling) in the `domain` or `application` layer.
- **Infrastructure**: Implement concrete provider logic in the `infrastructure` layer.
- **Abstractions**: Orchestration workflows should rely on abstractions, not on provider-specific data structures or APIs.
- **Unified Models**: Use unified request and response models within the application layer, and translate them to/from provider-specific formats within the infrastructure implementations.
- **Error Handling**: Ensure error handling maps provider-specific errors to domain-agnostic application errors using `thiserror`.
- Avoid hardcoding provider configurations; use environment variables or configuration files to inject provider settings into the infrastructure implementations.
