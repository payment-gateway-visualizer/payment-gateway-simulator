package com.paymentgateway.wallet_service.wallet;

import java.util.UUID;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;


public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, UUID> {

    // The 50 most recent lines of one wallet, newest first
    List<LedgerEntry> findTop50ByWalletIdOrderByCreatedAtDesc(UUID walletId);
}