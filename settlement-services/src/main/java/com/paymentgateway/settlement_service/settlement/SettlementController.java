package com.paymentgateway.settlement_service.settlement;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

// Admin only (see SecurityConfig).
@RestController
@RequestMapping("/api/v1/settlements")
@RequiredArgsConstructor
public class SettlementController {

    private final SettlementService settlementService;
    private final SettlementRunRepository runRepository;

    // History, newest first
    @GetMapping
    public List<SettlementRunResponse> list() {
        return runRepository.findAllByOrderByStartedAtDesc().stream()
                .map(SettlementRunResponse::from)
                .toList();
    }

    // "Run settlement now"
    @PostMapping("/run")
    public SettlementRunResponse run() {
        return SettlementRunResponse.from(settlementService.run(SettlementRun.Trigger.MANUAL));
    }
}