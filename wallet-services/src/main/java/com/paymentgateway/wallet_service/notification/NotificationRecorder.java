package com.paymentgateway.wallet_service.notification;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.UUID;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.paymentgateway.wallet_service.payment.PaymentRequest;

import lombok.RequiredArgsConstructor;

// Writes the messages people see in their bell. It is called from inside the payment's own transaction
// (MANDATORY), so a message exists only if the payment really changed.
@Component
@RequiredArgsConstructor
public class NotificationRecorder {

    private final NotificationRepository repository;

    // The customer said yes: both sides hear about it.
    @Transactional(propagation = Propagation.MANDATORY)
    public void paymentApproved(PaymentRequest r) {
        String amount = kes(r.getAmountCents());
        add(r.getMerchantId(), r, Notification.Type.PAYMENT_APPROVED,
                r.getCustomerName() + " paid " + amount + " for " + r.getReason());
        add(r.getCustomerId(), r, Notification.Type.PAYMENT_APPROVED,
                "Your payment of " + amount + " to " + r.getMerchantName() + " for " + r.getReason()
                        + " was successful");
    }

    // The customer said no: both sides hear about it.
    @Transactional(propagation = Propagation.MANDATORY)
    public void paymentRejected(PaymentRequest r) {
        String amount = kes(r.getAmountCents());
        add(r.getMerchantId(), r, Notification.Type.PAYMENT_REJECTED,
                r.getCustomerName() + " declined " + amount + " for " + r.getReason());
        add(r.getCustomerId(), r, Notification.Type.PAYMENT_REJECTED,
                "You declined " + amount + " from " + r.getMerchantName() + " for " + r.getReason());
    }

    // Settlement released the money: only the merchant hears about it.
    @Transactional(propagation = Propagation.MANDATORY)
    public void paymentSettled(PaymentRequest r) {
        add(r.getMerchantId(), r, Notification.Type.PAYMENT_SETTLED,
                kes(r.getAmountCents()) + " for " + r.getReason()
                        + " has been settled to your available balance");
    }

    private void add(UUID userId, PaymentRequest r, Notification.Type type, String message) {
        if (repository.existsByUserIdAndRequestIdAndType(userId, r.getId(), type)) {
            return; // already written
        }
        repository.save(new Notification(userId, r.getId(), type, message));
    }

    // 5000 cents -> "KES 50.00". Locale.US keeps the format the same on every computer.
    private String kes(long cents) {
        return String.format(Locale.US, "KES %,.2f", BigDecimal.valueOf(cents, 2));
    }
}