package com.paymentgateway.wallet_service.callback;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

// Admin only (see SecurityConfig). Totals across all merchants, with no merchant details.
@RestController
@RequestMapping("/api/v1/callbacks/stats")
@RequiredArgsConstructor
public class CallbackStatsController {

    private final CallbackStatsService service;

    @GetMapping
    CallbackStatsResponse stats() {
        return service.stats();
    }
}