package com.paymentgateway.wallet_service.callback;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.paymentgateway.wallet_service.payment.PaymentRequest;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.ObjectMapper;

// Writes the "something happened" note for a merchant. It never sends anything: a separate sender does that later.
@Component
@RequiredArgsConstructor
public class CallbackEventRecorder {

    private static final String CURRENCY = "KES";

    private final CallbackEndpointRepository endpointRepository;
    private final CallbackEventRepository eventRepository;
    private final ObjectMapper objectMapper;

    // MANDATORY means: this must be called from inside a transaction that is already open.
    // So the note is saved or rolled back together with the money movement, never on its own.
    @Transactional(propagation = Propagation.MANDATORY)
    public void record(PaymentRequest request, CallbackEvent.Type type) {
        UUID merchantId = request.getMerchantId();

        // No registered URL means nobody to tell, so we don't pile up events that will never be sent
        if (!endpointRepository.existsById(merchantId)) {
            return;
        }
        // Same event for the same payment is only ever recorded once
        if (eventRepository.existsByRequestIdAndEventType(request.getId(), type)) {
            return;
        }

        eventRepository.save(new CallbackEvent(merchantId, request.getId(), type, buildPayload(request, type)));
    }

    private String buildPayload(PaymentRequest request, CallbackEvent.Type type) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("requestId", request.getId().toString());
        data.put("amountCents", request.getAmountCents());
        data.put("currency", CURRENCY);
        data.put("reason", request.getReason());
        data.put("status", statusFor(type));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", type.name());
        body.put("occurredAt", Instant.now().toString());
        body.put("data", data);

        return objectMapper.writeValueAsString(body);
    }

    // The status is decided by the kind of event, not read from the request. At settlement time the
    // request object in memory still says PENDING, because settlement changes the database in bulk.
    private String statusFor(CallbackEvent.Type type) {
        return switch (type) {
            case PAYMENT_RECEIVED -> "PENDING"; // customer paid, money waits in pending balance
            case PAYMENT_SETTLED -> "PAID"; // settlement released the money
            case PAYMENT_DECLINED -> "FAILED"; // customer said no
        };
    }
}
