package com.paymentgateway.wallet_service.wallet;

import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.paymentgateway.wallet_service.wallet.LedgerEntry.BalanceType;
import com.paymentgateway.wallet_service.wallet.LedgerEntry.Direction;
import com.paymentgateway.wallet_service.wallet.LedgerEntry.EntryType;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.paymentgateway.wallet_service.payment.PaymentRequest;
import com.paymentgateway.wallet_service.payment.PaymentRequestRepository;

@Service
@RequiredArgsConstructor
@Slf4j
public class WalletService {

    private final WalletRepository walletRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final PaymentRequestRepository paymentRequestRepository;

    // The wallet is created automatically the first time its owner asks for it.
    public Wallet getOrCreate(UUID userId) {
        return walletRepository.findByUserId(userId)
                .orElseGet(() -> create(userId));
    }

    private Wallet create(UUID userId) {
        try {
            Wallet wallet = walletRepository.saveAndFlush(new Wallet(userId));
            log.info("Created wallet for user {}", userId);
            return wallet;
        } catch (DataIntegrityViolationException e) {
            // Two first requests arrived at once and the other one won.
            return walletRepository.findByUserId(userId).orElseThrow();
        }
    }

    // Adds mock money. The balance change and the ledger entry succeed together or
    // not at all.
    @Transactional
    public Wallet topUp(UUID userId, long amountCents) {
        Wallet wallet = walletRepository.findWithLockByUserId(userId)
                .orElseGet(() -> walletRepository.save(new Wallet(userId)));

        wallet.credit(amountCents);

        ledgerEntryRepository.save(new LedgerEntry(
                UUID.randomUUID(), wallet.getId(),
                EntryType.TOP_UP, Direction.CREDIT, BalanceType.AVAILABLE,
                amountCents, wallet.getAvailableCents()));

        log.info("Top-up of {} cents for wallet {}", amountCents, wallet.getId());
        return wallet;
    }
        // The latest 50 ledger lines of this user's wallet, each with a readable description
    @Transactional(readOnly = true)
    public List<TransactionResponse> listTransactions(UUID userId) {
        Optional<Wallet> wallet = walletRepository.findByUserId(userId);
        if (wallet.isEmpty()) {
            return List.of(); // no wallet yet means no transactions
        }

        List<LedgerEntry> entries =
                ledgerEntryRepository.findTop50ByWalletIdOrderByCreatedAtDesc(wallet.get().getId());

        // For payment lines, the transaction id is the payment request id. Fetch them all at once.
        Set<UUID> requestIds = entries.stream()
                .filter(e -> e.getEntryType() == EntryType.PAYMENT)
                .map(LedgerEntry::getTransactionId)
                .collect(Collectors.toSet());
        Map<UUID, PaymentRequest> requests = paymentRequestRepository.findAllById(requestIds).stream()
                .collect(Collectors.toMap(PaymentRequest::getId, Function.identity()));

        return entries.stream()
                .map(e -> TransactionResponse.from(e, describe(e, requests.get(e.getTransactionId()))))
                .toList();
    }

    private static String describe(LedgerEntry entry, PaymentRequest request) {
        return switch (entry.getEntryType()) {
            case TOP_UP -> "Top-up";
            case SETTLEMENT -> "Settlement";
            case REVERSAL -> "Reversal";
            case PAYMENT -> {
                if (request == null) {
                    yield "Payment";
                }
                yield entry.getDirection() == Direction.DEBIT
                        ? "Paid " + request.getMerchantName() + ": " + request.getReason()
                        : "Received from " + request.getCustomerName() + ": " + request.getReason();
            }
        };
    }
}