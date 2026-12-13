package com.paymentgateway.settlement_service.settlement;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

// Starts the daily settlement run on schedule.
@Component
@RequiredArgsConstructor
@Slf4j
public class SettlementScheduler {

    private final SettlementService settlementService;

    @Scheduled(cron = "${app.settlement.cron}", zone = "${app.settlement.zone}")
    public void runDaily() {
        log.info("Scheduled settlement starting");
        try {
            settlementService.run(SettlementRun.Trigger.SCHEDULED);
        } catch (RunInProgressException e) {
            log.warn("Skipped the scheduled settlement because a run is already in progress.");
        }
    }
}