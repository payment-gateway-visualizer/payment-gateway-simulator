package com.paymentgateway.wallet_service.payment;

import java.util.List;
import java.util.UUID;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

public interface PaymentRequestRepository extends JpaRepository<PaymentRequest, UUID> {

    List<PaymentRequest> findByMerchantIdOrderByCreatedAtDesc(UUID merchantId);

    List<PaymentRequest> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);

    List<PaymentRequest> findByMerchantIdAndStatusOrderByCreatedAtDesc(UUID merchantId, PaymentRequest.Status status);

    List<PaymentRequest> findByCustomerIdAndStatusOrderByCreatedAtDesc(UUID customerId, PaymentRequest.Status status);

        // Locks the row until the transaction ends, so two clicks cannot both pay it
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PaymentRequest> findWithLockById(UUID id);
}