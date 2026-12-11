CREATE TABLE catalog.search_query_logs (
    id BIGSERIAL NOT NULL,
    normalized_query VARCHAR NOT NULL,
    result_count INTEGER NOT NULL,
    searched_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT search_query_logs_pkey PRIMARY KEY (id),
    CONSTRAINT search_query_logs_result_count_check CHECK (result_count >= 0)
);

CREATE INDEX search_query_logs_normalized_query_idx ON catalog.search_query_logs (normalized_query);
CREATE INDEX search_query_logs_searched_at_idx ON catalog.search_query_logs (searched_at);

CREATE TABLE catalog.search_concepts (
    id BIGSERIAL NOT NULL,
    key_phrase VARCHAR NOT NULL,
    target_type VARCHAR NOT NULL,
    target_value VARCHAR NOT NULL,
    status VARCHAR NOT NULL DEFAULT 'proposed',
    source VARCHAR NOT NULL,
    confidence DECIMAL(5,4),
    query_count INTEGER,
    reject_reason TEXT,
    decided_by BIGINT,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    decided_at TIMESTAMP(6),
    CONSTRAINT search_concepts_pkey PRIMARY KEY (id),
    CONSTRAINT search_concepts_target_type_check CHECK (target_type IN ('category', 'term', 'certification', 'none')),
    CONSTRAINT search_concepts_status_check CHECK (status IN ('proposed', 'applied', 'rejected', 'blocked', 'removed')),
    CONSTRAINT search_concepts_source_check CHECK (source IN ('handwritten', 'auto', 'admin')),
    CONSTRAINT search_concepts_confidence_check CHECK (confidence BETWEEN 0 AND 1),
    CONSTRAINT search_concepts_query_count_check CHECK (query_count >= 0)
);

CREATE UNIQUE INDEX search_concepts_key_phrase_target_type_target_value_key ON catalog.search_concepts (key_phrase, target_type, target_value);
CREATE INDEX search_concepts_status_idx ON catalog.search_concepts (status);
