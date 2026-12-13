package com.paymentgateway.wallet_service.wallet;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

// The wallet's record that one settlement run was applied to one wallet.
@Entity
@Table(name = "wallet_settlements")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WalletSettlement {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "run_id", nullable = false, updatable = false)
    private UUID runId;

    @Column(name = "wallet_id", nullable = false, updatable = false)
    private UUID walletId;

    @Column(name = "amount_cents", nullable = false, updatable = false)
    private long amountCents;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public WalletSettlement(UUID runId, UUID walletId, long amountCents) {
        this.runId = runId;
        this.walletId = walletId;
        this.amountCents = amountCents;
        this.createdAt = Instant.now();
    }
}
