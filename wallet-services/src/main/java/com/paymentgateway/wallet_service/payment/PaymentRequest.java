package com.paymentgateway.wallet_service.payment;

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

@Entity
@Table(name = "payment_requests")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PaymentRequest {

    public enum Status { PENDING, PAID, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "merchant_id", nullable = false, updatable = false)
    private UUID merchantId;

    @Column(name = "customer_id", nullable = false, updatable = false)
    private UUID customerId;

    @Column(name = "merchant_name", nullable = false, updatable = false, length = 120)
    private String merchantName;

    @Column(name = "customer_name", nullable = false, updatable = false, length = 120)
    private String customerName;

    @Column(name = "amount_cents", nullable = false, updatable = false)
    private long amountCents;

    @Column(nullable = false, updatable = false, length = 140)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Status status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "paid_at")
    private Instant paidAt;

    public PaymentRequest(UUID merchantId, UUID customerId, String merchantName,
            String customerName, long amountCents, String reason) {
        this.merchantId = merchantId;
        this.customerId = customerId;
        this.merchantName = merchantName;
        this.customerName = customerName;
        this.amountCents = amountCents;
        this.reason = reason;
        this.status = Status.PENDING;
        this.createdAt = Instant.now();
    }
            // Still waiting for the customer to decide: not rejected, and no money has moved yet
    public boolean isPending() {
        return status == Status.PENDING && paidAt == null;
    }

    // The customer has paid. The money is in the merchant's pending balance,
    // but the status stays PENDING until settlement releases it.
    public boolean hasCustomerPaid() {
        return paidAt != null;
    }

        // What the customer should see: PAID the moment they have paid,
    // even while the merchant's money is still in pending balance
    public Status statusForCustomer() {
        return hasCustomerPaid() ? Status.PAID : status;
    }

    // The customer approved and the money moved. We only record when;
    // the status changes to PAID later, when settlement moves the money.
    public void markApproved() {
        requirePending();
        paidAt = Instant.now();
    }

    // Settlement released the merchant's money, so the payment is now fully paid
    public void markSettled() {
        if (status != Status.PENDING || paidAt == null) {
            throw new IllegalStateException("payment request is not awaiting settlement");
        }
        status = Status.PAID;
    }

    // The customer rejected it. No money moved.
    public void markFailed() {
        requirePending();
        status = Status.FAILED;
    }

    private void requirePending() {
        if (!isPending()) {
            throw new IllegalStateException("payment request is not pending");
        }
    }
}
