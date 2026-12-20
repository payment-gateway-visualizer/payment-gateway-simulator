package com.paymentgateway.wallet_service.notification;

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

// One short message for one person about one payment. The sentence is written when the event happens.
@Entity
@Table(name = "notifications")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Notification {

    public enum Type { PAYMENT_APPROVED, PAYMENT_REJECTED, PAYMENT_SETTLED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "request_id", nullable = false, updatable = false)
    private UUID requestId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private Type type;

    @Column(nullable = false, updatable = false, length = 400)
    private String message;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "read_at")
    private Instant readAt;

    public Notification(UUID userId, UUID requestId, Type type, String message) {
        this.userId = userId;
        this.requestId = requestId;
        this.type = type;
        this.message = message;
        this.createdAt = Instant.now();
    }

    // Opening a message marks it read. Doing it twice changes nothing.
    public void markRead() {
        if (readAt == null) {
            readAt = Instant.now();
        }
    }
}