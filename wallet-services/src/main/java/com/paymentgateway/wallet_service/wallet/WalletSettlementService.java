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

import com.paymentgateway.wallet_service.payment.PaymentRequest;
import com.paymentgateway.wallet_service.payment.PaymentRequestRepository;
import com.paymentgateway.wallet_service.callback.CallbackEvent;
import com.paymentgateway.wallet_service.callback.CallbackEventRecorder;

@Service
@RequiredArgsConstructor
@Slf4j
public class WalletSettlementService {

        private final WalletRepository walletRepository;
        private final LedgerEntryRepository ledgerEntryRepository;
        private final WalletSettlementRepository settlementRepository;
        private final PaymentRequestRepository paymentRequestRepository;
        private final CallbackEventRecorder callbackEventRecorder;

        public record PendingWallet(UUID userId, long pendingCents) {
        }

        public record SettleResult(UUID userId, long movedCents, boolean alreadyApplied) {
        }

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
                Optional<WalletSettlement> done = settlementRepository.findByRunIdAndWalletId(runId, wallet.getId());
                if (done.isPresent()) {
                        return new SettleResult(merchantId, done.get().getAmountCents(), true);
                }

                long moved = wallet.settlePending();
                if (moved == 0) {
                        return new SettleResult(merchantId, 0, false); // nothing was waiting
                }

                WalletSettlement settlement = settlementRepository
                                .save(new WalletSettlement(runId, wallet.getId(), moved));
                // Both lines share the settlement id, so one search shows the whole move
                ledgerEntryRepository.saveAll(List.of(
                                new LedgerEntry(settlement.getId(), wallet.getId(),
                                                EntryType.SETTLEMENT, Direction.DEBIT, BalanceType.PENDING,
                                                moved, wallet.getPendingCents()),
                                new LedgerEntry(settlement.getId(), wallet.getId(),
                                                EntryType.SETTLEMENT, Direction.CREDIT, BalanceType.AVAILABLE,
                                                moved, wallet.getAvailableCents())));

                // One "settled" note per payment being released. Read them first, because the
                // bulk update below
                // changes them all at once and never shows us which ones it touched.
                paymentRequestRepository
                                .findByMerchantIdAndStatusAndPaidAtIsNotNull(merchantId, PaymentRequest.Status.PENDING)
                                .forEach(r -> callbackEventRecorder.record(r, CallbackEvent.Type.PAYMENT_SETTLED));

                // The money is available now, so the requests behind it are fully paid.
                // Same transaction as the balance move: both succeed or both roll back.
                int released = paymentRequestRepository.updateStatusForPaidRequests(
                                merchantId, PaymentRequest.Status.PENDING, PaymentRequest.Status.PAID);

                log.info("Settled {} cents for wallet {} in run {} ({} requests now PAID)",
                                moved, wallet.getId(), runId, released);
                return new SettleResult(merchantId, moved, false);
        }
}