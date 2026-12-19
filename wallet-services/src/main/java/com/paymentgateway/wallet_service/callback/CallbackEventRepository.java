package com.paymentgateway.wallet_service.callback;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.time.Instant;

public interface CallbackEventRepository extends JpaRepository<CallbackEvent, UUID> {

    // Used to make sure we never record the same event twice for one payment
    boolean existsByRequestIdAndEventType(UUID requestId, CallbackEvent.Type eventType);
        // The next batch of events that are due now, oldest first. A small batch keeps each timer round short.
    List<CallbackEvent> findTop20ByStatusAndNextAttemptAtLessThanEqualOrderByNextAttemptAtAsc(
            CallbackEvent.Status status, Instant now);
}
