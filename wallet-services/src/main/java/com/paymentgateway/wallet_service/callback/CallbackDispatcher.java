package com.paymentgateway.wallet_service.callback;

import java.time.Instant;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

// Every few seconds: pick up the events that are due, send each one, and save what happened.
@Component
@RequiredArgsConstructor
@Slf4j
public class CallbackDispatcher {

    private final CallbackEventRepository eventRepository;
    private final CallbackEndpointRepository endpointRepository;
    private final CallbackSender sender;

    // fixedDelay waits for one round to finish, then 5 seconds, then starts the next.
    // So two rounds never overlap, even when a merchant's site is slow.
    //
    // There is deliberately NO @Transactional here. A transaction would stay open during the slow
    // web call to the merchant. Each save below is its own short transaction instead.
    @Scheduled(fixedDelayString = "${app.callbacks.poll-delay-ms:5000}")
    public void deliverDueEvents() {
        List<CallbackEvent> due = eventRepository
                .findTop20ByStatusAndNextAttemptAtLessThanEqualOrderByNextAttemptAtAsc(
                        CallbackEvent.Status.PENDING, Instant.now());

        for (CallbackEvent event : due) {
            try {
                deliver(event);
            } catch (Exception e) {
                // One broken event must not stop the others from being sent
                log.error("Could not process callback event {}", event.getId(), e);
            }
        }
    }

    private void deliver(CallbackEvent event) {
        CallbackSender.Outcome outcome = endpointRepository.findById(event.getMerchantId())
                .map(endpoint -> sender.send(endpoint, event))
                .orElse(CallbackSender.Outcome.failed("No callback URL registered"));

        if (outcome.success()) {
            event.markDelivered();
        } else {
            event.markAttemptFailed(outcome.error());
        }
        eventRepository.save(event);

        // Never log the message body or the secret, only what happened
        log.info("Callback {} ({}) attempt {}: {}", event.getId(), event.getEventType(), event.getAttempts(),
                outcome.success() ? "delivered" : "failed - " + outcome.error());
    }
}