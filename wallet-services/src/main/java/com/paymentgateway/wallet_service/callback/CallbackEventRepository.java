package com.paymentgateway.wallet_service.callback;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CallbackEventRepository extends JpaRepository<CallbackEvent, UUID> {

    // Used to make sure we never record the same event twice for one payment
    boolean existsByRequestIdAndEventType(UUID requestId, CallbackEvent.Type eventType);
}