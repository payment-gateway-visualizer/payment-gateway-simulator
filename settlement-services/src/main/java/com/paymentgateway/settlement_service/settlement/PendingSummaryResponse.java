package com.paymentgateway.settlement_service.settlement;

// What the admin sees before pressing "Run settlement": how many merchants have money waiting, and how much.
public record PendingSummaryResponse(int merchants, long amountCents) {}