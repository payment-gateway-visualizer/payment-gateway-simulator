-- Where a merchant wants to be called, and the secret we sign messages with
CREATE TABLE callback_endpoints (
    merchant_id  UUID          PRIMARY KEY,
    url          VARCHAR(500)  NOT NULL,
    secret       VARCHAR(64)   NOT NULL,
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT ck_callback_url CHECK (url ~ '^https?://')
);

-- One row per message we owe a merchant
CREATE TABLE callback_events (
    id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id      UUID          NOT NULL,
    request_id       UUID          NOT NULL REFERENCES payment_requests (id),
    event_type       VARCHAR(20)   NOT NULL,
    payload          TEXT          NOT NULL,
    status           VARCHAR(10)   NOT NULL DEFAULT 'PENDING',
    attempts         INT           NOT NULL DEFAULT 0,
    next_attempt_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    last_error       VARCHAR(300),
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    delivered_at     TIMESTAMPTZ,

    CONSTRAINT uq_callback_request_type UNIQUE (request_id, event_type),
    CONSTRAINT ck_callback_type     CHECK (event_type IN ('PAYMENT_RECEIVED', 'PAYMENT_SETTLED', 'PAYMENT_DECLINED')),
    CONSTRAINT ck_callback_status   CHECK (status IN ('PENDING', 'DELIVERED', 'FAILED')),
    CONSTRAINT ck_callback_attempts CHECK (attempts >= 0)
);

-- The sender job looks for "pending and due", so make that lookup fast
CREATE INDEX idx_callback_due ON callback_events (status, next_attempt_at);
CREATE INDEX idx_callback_merchant ON callback_events (merchant_id, created_at DESC);