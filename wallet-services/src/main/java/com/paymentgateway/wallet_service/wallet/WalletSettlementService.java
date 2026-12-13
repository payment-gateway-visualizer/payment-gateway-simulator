package com.paymentgateway.wallet_service.wallet;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.paymentgateway.wallet_service.common.ApiException;
import com.paymentgateway.wallet_service.wallet.LedgerEntry.BalanceType;
import com.paymentgateway.wallet_service.wallet.LedgerEntry.Direction;
import com.paymentgateway.wallet_service.wallet.LedgerEntry.EntryType;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class WalletSettlementService {

    private final WalletRepository walletRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final WalletSettlementRepository settlementRepository;

    public record PendingWallet(UUID userId, long pendingCents) {}

    public record SettleResult(UUID userId, long movedCents, boolean alreadyApplied) {}

    // Which merchants have money waiting to be settled
    @Transactional(readOnly = true)
    public List<PendingWallet> listPending() {
        return walletRepository.findByPendingCentsGreaterThan(0).stream()
                .map(w -> new PendingWallet(w.getUserId(), w.getPendingCents()))
                .toList();
    }

    // Move one merchant's pending money to available, once per run.
    @Transactional
    public SettleResult settle(UUID runId, UUID merchantId) {
        Wallet wallet = walletRepository.findWithLockByUserId(merchantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "WALLET_NOT_FOUND"));

        // Already applied in this run? Same answer, nothing moves.
        Optional<WalletSettlement> done =
                settlementRepository.findByRunIdAndWalletId(runId, wallet.getId());
        if (done.isPresent()) {
            return new SettleResult(merchantId, done.get().getAmountCents(), true);
        }

        long moved = wallet.settlePending();
        if (moved == 0) {
            return new SettleResult(merchantId, 0, false); // nothing was waiting
        }

        WalletSettlement settlement =
                settlementRepository.save(new WalletSettlement(runId, wallet.getId(), moved));

        // Both lines share the settlement id, so one search shows the whole move
        ledgerEntryRepository.saveAll(List.of(
                new LedgerEntry(settlement.getId(), wallet.getId(),
                        EntryType.SETTLEMENT, Direction.DEBIT, BalanceType.PENDING,
                        moved, wallet.getPendingCents()),
                new LedgerEntry(settlement.getId(), wallet.getId(),
                        EntryType.SETTLEMENT, Direction.CREDIT, BalanceType.AVAILABLE,
                        moved, wallet.getAvailableCents())));

        log.info("Settled {} cents for wallet {} in run {}", moved, wallet.getId(), runId);
        return new SettleResult(merchantId, moved, false);
    }
}