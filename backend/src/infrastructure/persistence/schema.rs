// @generated automatically by Diesel CLI or manually maintained

diesel::table! {
    apps (id) {
        id -> Int8,
        uuid -> Uuid,
        #[max_length = 256]
        name -> Varchar,
        description -> Nullable<Text>,
        icon -> Nullable<Text>,
        #[max_length = 32]
        app_type -> Varchar,
        created_at -> Timestamptz,
        created_by -> Text,
        updated_at -> Nullable<Timestamptz>,
        updated_by -> Nullable<Text>,
        deleted_at -> Nullable<Timestamptz>,
        deleted_by -> Nullable<Text>,
    }
}

diesel::table! {
    app_workflows (id) {
        id -> Int8,
        uuid -> Uuid,
        app_uuid -> Uuid,
        #[max_length = 256]
        name -> Varchar,
        description -> Nullable<Text>,
        icon -> Nullable<Text>,
        version -> Int4,
        nodes -> Jsonb,
        edges -> Jsonb,
        created_at -> Timestamptz,
        created_by -> Text,
        updated_at -> Nullable<Timestamptz>,
        updated_by -> Nullable<Text>,
        deleted_at -> Nullable<Timestamptz>,
        deleted_by -> Nullable<Text>,
    }
}

diesel::table! {
    users (id) {
        id -> Int8,
        uuid -> Uuid,
        email -> Text,
        password_hash -> Nullable<Text>,
        name -> Text,
        username -> Text,
        google_id -> Nullable<Text>,
        created_at -> Timestamptz,
        created_by -> Text,
        updated_at -> Nullable<Timestamptz>,
        updated_by -> Nullable<Text>,
        deleted_at -> Nullable<Timestamptz>,
        deleted_by -> Nullable<Text>,
    }
}

diesel::table! {
    refresh_tokens (id) {
        id -> Int8,
        uuid -> Uuid,
        user_uuid -> Uuid,
        token_hash -> Text,
        expires_at -> Timestamptz,
        revoked_at -> Nullable<Timestamptz>,
        created_at -> Timestamptz,
    }
}

diesel::table! {
    plugins (id) {
        id -> Int8,
        uuid -> Uuid,
        #[max_length = 128]
        slug -> Varchar,
        #[max_length = 64]
        version -> Varchar,
        #[max_length = 64]
        pinned_version -> Varchar,
        manifest_json -> Jsonb,
        #[max_length = 32]
        plugin_type -> Varchar,
        #[max_length = 64]
        category -> Varchar,
        is_signed -> Bool,
        #[max_length = 16]
        signature_status -> Varchar,
        is_enabled -> Bool,
        #[max_length = 32]
        install_source -> Varchar,
        #[max_length = 16]
        auto_update_mode -> Varchar,
        #[max_length = 32]
        install_status -> Varchar,
        #[max_length = 128]
        installed_by -> Varchar,
        package_path -> Nullable<Text>,
        last_checked_at -> Nullable<Timestamptz>,
        last_error -> Nullable<Text>,
        installed_at -> Timestamptz,
        created_at -> Timestamptz,
        created_by -> Text,
        updated_at -> Nullable<Timestamptz>,
        updated_by -> Nullable<Text>,
        deleted_at -> Nullable<Timestamptz>,
        deleted_by -> Nullable<Text>,
    }
}

diesel::table! {
    plugin_credentials (id) {
        id -> Int8,
        uuid -> Uuid,
        user_uuid -> Uuid,
        plugin_uuid -> Uuid,
        #[max_length = 128]
        credential_name -> Varchar,
        encrypted_value -> Text,
        created_at -> Timestamptz,
        updated_at -> Nullable<Timestamptz>,
        deleted_at -> Nullable<Timestamptz>,
    }
}

diesel::table! {
    plugin_instances (id) {
        id -> Int8,
        uuid -> Uuid,
        plugin_uuid -> Uuid,
        #[max_length = 16]
        runtime_type -> Varchar,
        #[max_length = 16]
        status -> Varchar,
        pid -> Nullable<Int4>,
        port -> Nullable<Int4>,
        started_at -> Nullable<Timestamptz>,
        last_heartbeat -> Nullable<Timestamptz>,
        created_at -> Timestamptz,
        updated_at -> Nullable<Timestamptz>,
        deleted_at -> Nullable<Timestamptz>,
    }
}

diesel::table! {
    plugin_webhook_tokens (id) {
        id -> Int8,
        uuid -> Uuid,
        plugin_uuid -> Uuid,
        user_uuid -> Uuid,
        #[max_length = 128]
        token -> Varchar,
        description -> Nullable<Text>,
        last_triggered_at -> Nullable<Timestamptz>,
        created_at -> Timestamptz,
        updated_at -> Nullable<Timestamptz>,
        deleted_at -> Nullable<Timestamptz>,
    }
}

diesel::table! {
    catalog_plugins (id) {
        id -> Int8,
        uuid -> Uuid,
        #[max_length = 128]
        slug -> Varchar,
        #[max_length = 32]
        plugin_type -> Varchar,
        #[max_length = 256]
        display_name -> Varchar,
        #[max_length = 64]
        category -> Varchar,
        #[max_length = 64]
        current_version -> Varchar,
        #[max_length = 16]
        publish_status -> Varchar,
        #[max_length = 128]
        author -> Varchar,
        description -> Nullable<Text>,
        is_signed -> Bool,
        #[max_length = 16]
        signature_status -> Varchar,
        created_at -> Timestamptz,
        created_by -> Text,
        updated_at -> Nullable<Timestamptz>,
        updated_by -> Nullable<Text>,
        deleted_at -> Nullable<Timestamptz>,
        deleted_by -> Nullable<Text>,
    }
}

diesel::table! {
    catalog_plugin_versions (id) {
        id -> Int8,
        uuid -> Uuid,
        #[max_length = 128]
        plugin_slug -> Varchar,
        #[max_length = 64]
        version -> Varchar,
        manifest_json -> Jsonb,
        #[max_length = 64]
        manifest_hash -> Varchar,
        release_notes -> Nullable<Text>,
        #[max_length = 64]
        min_backend_version -> Nullable<Varchar>,
        #[max_length = 64]
        min_daemon_version -> Nullable<Varchar>,
        #[max_length = 16]
        version_status -> Varchar,
        published_at -> Timestamptz,
        created_at -> Timestamptz,
        created_by -> Text,
        updated_at -> Nullable<Timestamptz>,
        updated_by -> Nullable<Text>,
        deleted_at -> Nullable<Timestamptz>,
        deleted_by -> Nullable<Text>,
    }
}

diesel::table! {
    knowledge_collections (id) {
        id -> Int8,
        uuid -> Uuid,
        #[max_length = 256]
        name -> Varchar,
        description -> Nullable<Text>,
        rag_config -> Jsonb,
        created_at -> Timestamptz,
        created_by -> Text,
        updated_at -> Nullable<Timestamptz>,
        updated_by -> Nullable<Text>,
        deleted_at -> Nullable<Timestamptz>,
        deleted_by -> Nullable<Text>,
    }
}

diesel::table! {
    knowledge_documents (id) {
        id -> Int8,
        uuid -> Uuid,
        collection_uuid -> Uuid,
        #[max_length = 512]
        file_name -> Varchar,
        #[max_length = 128]
        mime_type -> Varchar,
        size_bytes -> Int8,
        chunk_count -> Int4,
        #[max_length = 32]
        status -> Varchar,
        error_message -> Nullable<Text>,
        uploaded_at -> Timestamptz,
        created_at -> Timestamptz,
        created_by -> Text,
        updated_at -> Nullable<Timestamptz>,
        updated_by -> Nullable<Text>,
        deleted_at -> Nullable<Timestamptz>,
        deleted_by -> Nullable<Text>,
    }
}

diesel::table! {
    use diesel::sql_types::*;
    use pgvector::sql_types::*;

    knowledge_chunks (id) {
        id -> Int8,
        uuid -> Uuid,
        document_uuid -> Uuid,
        collection_uuid -> Uuid,
        ordinal -> Int4,
        content -> Text,
        metadata -> Jsonb,
        embedding -> Nullable<Vector>,
        created_at -> Timestamptz,
    }
}


diesel::allow_tables_to_appear_in_same_query!(
    apps,
    app_workflows,
    users,
    refresh_tokens,
    plugins,
    plugin_credentials,
    plugin_instances,
    plugin_webhook_tokens,
    catalog_plugins,
    catalog_plugin_versions,
    knowledge_collections,
    knowledge_documents,
    knowledge_chunks,
);
