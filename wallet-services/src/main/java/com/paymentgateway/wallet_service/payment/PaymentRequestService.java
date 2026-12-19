package com.paymentgateway.wallet_service.payment;

import java.util.UUID;

import org.springframework.stereotype.Service;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;

import com.paymentgateway.wallet_service.common.ApiException;
import com.paymentgateway.wallet_service.wallet.LedgerEntry;
import com.paymentgateway.wallet_service.wallet.LedgerEntry.BalanceType;
import com.paymentgateway.wallet_service.wallet.LedgerEntry.Direction;
import com.paymentgateway.wallet_service.wallet.LedgerEntry.EntryType;
import com.paymentgateway.wallet_service.wallet.LedgerEntryRepository;
import com.paymentgateway.wallet_service.wallet.Wallet;
import com.paymentgateway.wallet_service.wallet.WalletRepository;
import com.paymentgateway.wallet_service.callback.CallbackEvent;
import com.paymentgateway.wallet_service.callback.CallbackEventRecorder;

@Service
@RequiredArgsConstructor
public class PaymentRequestService {

    private final PaymentRequestRepository paymentRequestRepository;
    private final AuthClient authClient;
    private final WalletRepository walletRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final CallbackEventRecorder callbackEventRecorder;

    public PaymentRequest create(UUID merchantId, String merchantName, String callerToken,
            CreatePaymentRequest request) {
        CustomerInfo customer = authClient.findCustomer(request.customer().trim(), callerToken);

        return paymentRequestRepository.save(new PaymentRequest(merchantId, customer.id(),
                merchantName, customer.name(), request.amountCents(), request.reason().trim()));
    }

    @Transactional(readOnly = true)
    public List<PaymentRequest> list(UUID userId, boolean asMerchant, PaymentRequest.Status status) {
        if (asMerchant) {
            return status == null
                    ? paymentRequestRepository.findByMerchantIdOrderByCreatedAtDesc(userId)
                    : paymentRequestRepository.findByMerchantIdAndStatusOrderByCreatedAtDesc(userId, status);
        }
        List<PaymentRequest> mine = paymentRequestRepository.findByCustomerIdOrderByCreatedAtDesc(userId);
        if (status == null) {
            return mine;
        }
        // Filter by what the customer sees, so "PAID" includes requests awaiting
        // settlement
        return mine.stream().filter(r -> r.statusForCustomer() == status).toList();
    }

    // The customer pays. Money moves and two ledger lines are written, all in one
    // transaction:
    // everything happens or nothing does. The request stays PENDING until
    // settlement.
    @Transactional
    public PaymentRequest approve(UUID requestId, UUID customerId) {
        PaymentRequest request = loadForDecision(requestId, customerId);

        if (request.hasCustomerPaid()) {
            return request; // a repeated click gets the same answer and pays nothing twice
        }
        if (!request.isPending()) {
            throw new ApiException(HttpStatus.CONFLICT, "REQUEST_NOT_PENDING");
        }

        // Lock both wallets, smaller user id first, so two payments can never wait on
        // each other
        UUID merchantId = request.getMerchantId();
        Wallet customerWallet;
        Wallet merchantWallet;
        if (customerId.compareTo(merchantId) < 0) {
            customerWallet = lockWallet(customerId);
            merchantWallet = lockWallet(merchantId);
        } else {
            merchantWallet = lockWallet(merchantId);
            customerWallet = lockWallet(customerId);
        }

        long amount = request.getAmountCents();
        if (!customerWallet.canCover(amount)) {
            throw new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_FUNDS"); // request stays PENDING
        }

        customerWallet.debit(amount);
        merchantWallet.creditPending(amount);

        // Both lines share the request id, so one search shows the whole payment
        ledgerEntryRepository.saveAll(List.of(
                new LedgerEntry(request.getId(), customerWallet.getId(),
                        EntryType.PAYMENT, Direction.DEBIT, BalanceType.AVAILABLE,
                        amount, customerWallet.getAvailableCents()),
                new LedgerEntry(request.getId(), merchantWallet.getId(),
                        EntryType.PAYMENT, Direction.CREDIT, BalanceType.PENDING,
                        amount, merchantWallet.getPendingCents())));

        request.markApproved();
        request.markApproved();
        callbackEventRecorder.record(request, CallbackEvent.Type.PAYMENT_RECEIVED);
        return request;
        
    }

    // The customer says no. No money moves.
    @Transactional
    public PaymentRequest reject(UUID requestId, UUID customerId) {
        PaymentRequest request = loadForDecision(requestId, customerId);

        if (request.getStatus() == PaymentRequest.Status.FAILED) {
            return request; // already rejected: same answer
        }
        if (!request.isPending()) {
            throw new ApiException(HttpStatus.CONFLICT, "REQUEST_NOT_PENDING");
        }

        request.markFailed();
                request.markFailed();
        callbackEventRecorder.record(request, CallbackEvent.Type.PAYMENT_DECLINED);
        return request;
    }

    // Finds the request and locks it. If it doesn't exist or isn't this customer's,
    // the answer is
    // the same 404, so nobody learns which request ids exist.
    private PaymentRequest loadForDecision(UUID requestId, UUID customerId) {
        return paymentRequestRepository.findWithLockById(requestId)
                .filter(r -> r.getCustomerId().equals(customerId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_REQUEST_NOT_FOUND"));
    }

    private Wallet lockWallet(UUID userId) {
        return walletRepository.findWithLockByUserId(userId)
                .orElseGet(() -> walletRepository.save(new Wallet(userId)));
    }
}