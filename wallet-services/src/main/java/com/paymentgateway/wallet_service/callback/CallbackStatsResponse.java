package com.paymentgateway.wallet_service.callback;

// failed means "gave up after every retry": these are the ones that need a person to look.
// successRatePercent is null until at least one event has finished (delivered or failed).
public record CallbackStatsResponse(long delivered, long pending, long failed, Double successRatePercent) {
}
