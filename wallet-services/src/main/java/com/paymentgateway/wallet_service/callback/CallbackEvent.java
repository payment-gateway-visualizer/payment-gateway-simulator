package com.paymentgateway.wallet_service.callback;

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
import java.time.Duration;

// One "something happened" note waiting to be sent to a merchant. It is written in the same
// transaction as the money movement, so an event exists if and only if the payment really changed.
@Entity
@Table(name = "callback_events")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CallbackEvent {

    public enum Type { PAYMENT_RECEIVED, PAYMENT_SETTLED, PAYMENT_DECLINED }

    public enum Status { PENDING, DELIVERED, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "merchant_id", nullable = false, updatable = false)
    private UUID merchantId;

    @Column(name = "request_id", nullable = false, updatable = false)
    private UUID requestId;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, updatable = false, length = 20)
    private Type eventType;

    // The exact message body, fixed at creation. Retries send these same bytes, so the signature never changes.
    @Column(nullable = false, updatable = false, columnDefinition = "text")
    private String payload;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Status status;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "next_attempt_at", nullable = false)
    private Instant nextAttemptAt;

    @Column(name = "last_error", length = 300)
    private String lastError;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "delivered_at")
    private Instant deliveredAt;

    public CallbackEvent(UUID merchantId, UUID requestId, Type eventType, String payload) {
        this.merchantId = merchantId;
        this.requestId = requestId;
        this.eventType = eventType;
        this.payload = payload;
        this.status = Status.PENDING;
        this.attempts = 0;
        this.nextAttemptAt = Instant.now();
        this.createdAt = Instant.now();
    }
        // How long to wait after each failed attempt. After the last wait fails, the event is given up on.
    private static final Duration[] RETRY_WAITS = {
            Duration.ofMinutes(1), Duration.ofMinutes(5), Duration.ofMinutes(30),
            Duration.ofHours(2), Duration.ofHours(6) };

    // The merchant answered with success.
    public void markDelivered() {
        attempts++;
        status = Status.DELIVERED;
        deliveredAt = Instant.now();
        lastError = null;
    }

    // The attempt failed. Either schedule the next try, or give up after the last wait.
    public void markAttemptFailed(String error) {
        attempts++;
        lastError = error == null ? null : error.substring(0, Math.min(error.length(), 300));
        if (attempts > RETRY_WAITS.length) {
            status = Status.FAILED; // needs a human to look at it
        } else {
            nextAttemptAt = Instant.now().plus(RETRY_WAITS[attempts - 1]);
        }
    }
}