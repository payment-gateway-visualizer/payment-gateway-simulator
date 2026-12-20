-- A short message for one person (a customer or a merchant) about one payment
CREATE TABLE notifications (
    id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID          NOT NULL,
    request_id  UUID          NOT NULL REFERENCES payment_requests (id),
    type        VARCHAR(20)   NOT NULL,
    message     VARCHAR(400)  NOT NULL,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    read_at     TIMESTAMPTZ,

    -- The same person never gets the same kind of message twice for one payment
    CONSTRAINT uq_notification UNIQUE (user_id, request_id, type),
    CONSTRAINT ck_notification_type CHECK (type IN ('PAYMENT_APPROVED', 'PAYMENT_REJECTED', 'PAYMENT_SETTLED'))
);

-- The bell asks "newest messages for this person", so index exactly that
CREATE INDEX idx_notifications_user ON notifications (user_id, created_at DESC);