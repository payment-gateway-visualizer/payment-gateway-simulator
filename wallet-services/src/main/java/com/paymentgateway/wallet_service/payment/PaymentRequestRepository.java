package com.paymentgateway.wallet_service.payment;

import java.util.List;
import java.util.UUID;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRequestRepository extends JpaRepository<PaymentRequest, UUID> {

    List<PaymentRequest> findByMerchantIdOrderByCreatedAtDesc(UUID merchantId);

    List<PaymentRequest> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);

    List<PaymentRequest> findByMerchantIdAndStatusOrderByCreatedAtDesc(UUID merchantId, PaymentRequest.Status status);


        // Locks the row until the transaction ends, so two clicks cannot both pay it
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PaymentRequest> findWithLockById(UUID id);

        // Settlement just released this merchant's money, so every request the customer has already
    // paid moves from PENDING to PAID. One UPDATE statement changes all of them at once.

    @Modifying
    @Query("update PaymentRequest p set p.status = :to "
            + "where p.merchantId = :merchantId and p.status = :from and p.paidAt is not null")
    int updateStatusForPaidRequests(@Param("merchantId") UUID merchantId,
            @Param("from") PaymentRequest.Status from,
            @Param("to") PaymentRequest.Status to);

                // The requests a settlement is about to release: customer has paid, status still PENDING
    List<PaymentRequest> findByMerchantIdAndStatusAndPaidAtIsNotNull(UUID merchantId, PaymentRequest.Status status);
}