package com.paymentgateway.wallet_service.wallet;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WalletSettlementRepository extends JpaRepository<WalletSettlement, UUID> {

    // Was this wallet already settled in this run?
    Optional<WalletSettlement> findByRunIdAndWalletId(UUID runId, UUID walletId);
}