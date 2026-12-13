package com.paymentgateway.wallet_service.wallet;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "wallets")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)

public class Wallet {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "available_cents", nullable = false)
    private long availableCents;

    @Column(name = "pending_cents", nullable = false)
    private long pendingCents;

    @Column(nullable = false, length = 3)
    private String currency = "KES";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Wallet(UUID userId) {
        this.userId = userId;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

        // Top-up: money arrives in the spendable balance
    public void credit(long amountCents) {
        requirePositive(amountCents);
        availableCents = Math.addExact(availableCents, amountCents);
    }

    // Can this wallet pay this amount right now?
    public boolean canCover(long amountCents) {
        return availableCents >= amountCents;
    }

    // Customer pays: money leaves the spendable balance
    public void debit(long amountCents) {
        requirePositive(amountCents);
        if (!canCover(amountCents)) {
            throw new IllegalStateException("insufficient funds");
        }
        availableCents = Math.subtractExact(availableCents, amountCents);
    }

    // Merchant is paid: money waits in the pending balance until settlement
    public void creditPending(long amountCents) {
        requirePositive(amountCents);
        pendingCents = Math.addExact(pendingCents, amountCents);
    }

    private static void requirePositive(long amountCents) {
        if (amountCents <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }
    }
        // Settlement: pending money becomes spendable. Returns how much moved.
    public long settlePending() {
        long moved = pendingCents;
        availableCents = Math.addExact(availableCents, moved);
        pendingCents = 0;
        return moved;
    }
}