CREATE TABLE wallet_settlements (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id        UUID         NOT NULL,
    wallet_id     UUID         NOT NULL REFERENCES wallets (id),
    amount_cents  BIGINT       NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT uq_wallet_settlements_run_wallet UNIQUE (run_id, wallet_id),
    CONSTRAINT ck_wallet_settlements_amount     CHECK (amount_cents > 0)
);