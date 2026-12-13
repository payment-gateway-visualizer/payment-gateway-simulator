CREATE TABLE settlement_runs (
    id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    trigger_type       VARCHAR(10)  NOT NULL,
    status             VARCHAR(10)  NOT NULL,
    started_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    finished_at        TIMESTAMPTZ,
    merchants_total    INT          NOT NULL DEFAULT 0,
    merchants_settled  INT          NOT NULL DEFAULT 0,
    amount_cents       BIGINT       NOT NULL DEFAULT 0,

    CONSTRAINT ck_settlement_runs_trigger CHECK (trigger_type IN ('SCHEDULED', 'MANUAL')),
    CONSTRAINT ck_settlement_runs_status  CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED')),
    CONSTRAINT ck_settlement_runs_amounts CHECK (merchants_total >= 0 AND merchants_settled >= 0 AND amount_cents >= 0)
);

CREATE TABLE settlement_items (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id        UUID         NOT NULL REFERENCES settlement_runs (id),
    merchant_id   UUID         NOT NULL,
    amount_cents  BIGINT       NOT NULL,
    status        VARCHAR(10)  NOT NULL,
    attempts      INT          NOT NULL DEFAULT 0,
    error         VARCHAR(255),
    settled_at    TIMESTAMPTZ,

    CONSTRAINT uq_settlement_items_run_merchant UNIQUE (run_id, merchant_id),
    CONSTRAINT ck_settlement_items_status       CHECK (status IN ('SETTLED', 'FAILED')),
    CONSTRAINT ck_settlement_items_amount       CHECK (amount_cents > 0)
);