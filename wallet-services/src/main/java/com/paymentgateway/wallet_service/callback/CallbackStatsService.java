package com.paymentgateway.wallet_service.callback;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CallbackStatsService {

    private final CallbackEventRepository eventRepository;

    @Transactional(readOnly = true)
    public CallbackStatsResponse stats() {
        long delivered = eventRepository.countByStatus(CallbackEvent.Status.DELIVERED);
        long pending = eventRepository.countByStatus(CallbackEvent.Status.PENDING);
        long failed = eventRepository.countByStatus(CallbackEvent.Status.FAILED);

        // Events still waiting haven't succeeded or failed yet, so they stay out of the rate
        long finished = delivered + failed;
        Double rate = finished == 0 ? null : Math.round(delivered * 1000.0 / finished) / 10.0;

        return new CallbackStatsResponse(delivered, pending, failed, rate);
    }
}