package com.paymentgateway.wallet_service.wallet;

import java.time.Instant;
import java.util.UUID;

public record TransactionResponse(
        UUID id,
        LedgerEntry.EntryType type,
        LedgerEntry.Direction direction,
        long amountCents,
        long balanceAfterCents,
        String description,
        Instant createdAt) {

    public static TransactionResponse from(LedgerEntry e, String description) {
        return new TransactionResponse(e.getId(), e.getEntryType(), e.getDirection(),
                e.getAmountCents(), e.getBalanceAfterCents(), description, e.getCreatedAt());
    }
}