package com.paymentgateway.settlement_service.settlement;

import java.time.Instant;

public record SettlementRunResponse(String id, Instant runAt, int merchants, long amountCents, String status) {

    static SettlementRunResponse from(SettlementRun run) {
        return new SettlementRunResponse(
                run.getId().toString(),
                run.getStartedAt(),
                run.getMerchantsTotal(),
                run.getAmountCents(),
                run.getStatus().name());
    }
}