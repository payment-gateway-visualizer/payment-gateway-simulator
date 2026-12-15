-- A request the customer has paid stays PENDING until settlement releases the merchant's money.
-- Earlier versions marked such requests PAID straight away, so put back the ones whose money
-- is still in the merchant's pending balance (no settlement for that merchant after they were paid).
UPDATE payment_requests pr
SET status = 'PENDING'
WHERE pr.status = 'PAID'
  AND NOT EXISTS (
        SELECT 1
        FROM wallet_settlements ws
        JOIN wallets w ON w.id = ws.wallet_id
        WHERE w.user_id = pr.merchant_id
          AND ws.created_at >= pr.paid_at);