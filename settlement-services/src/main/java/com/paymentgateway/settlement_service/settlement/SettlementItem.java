package com.paymentgateway.settlement_service.settlement;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "settlement_items")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SettlementItem {

    public enum Status { SETTLED, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "run_id", nullable = false)
    private UUID runId;

    @Column(name = "merchant_id", nullable = false)
    private UUID merchantId;

    @Column(name = "amount_cents", nullable = false)
    private long amountCents;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @Column(nullable = false)
    private int attempts;

    @Column(length = 255)
    private String error;

    @Column(name = "settled_at")
    private Instant settledAt;

    private SettlementItem(UUID runId, UUID merchantId, long amountCents, Status status, int attempts,
            String error, Instant settledAt) {
        this.runId = runId;
        this.merchantId = merchantId;
        this.amountCents = amountCents;
        this.status = status;
        this.attempts = attempts;
        this.error = error;
        this.settledAt = settledAt;
    }

    public static SettlementItem settled(UUID runId, UUID merchantId, long amountCents, int attempts) {
        return new SettlementItem(runId, merchantId, amountCents, Status.SETTLED, attempts, null, Instant.now());
    }

    public static SettlementItem failed(UUID runId, UUID merchantId, long amountCents, int attempts,
            String error) {
        String shortError = (error != null && error.length() > 255) ? error.substring(0, 255) : error;
        return new SettlementItem(runId, merchantId, amountCents, Status.FAILED, attempts, shortError, null);
    }
}