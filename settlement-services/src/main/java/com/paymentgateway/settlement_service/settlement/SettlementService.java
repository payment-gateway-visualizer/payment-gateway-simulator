package com.paymentgateway.settlement_service.settlement;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class SettlementService {

    private static final int MAX_ATTEMPTS = 3;

    private final WalletClient walletClient;
    private final SettlementRunRepository runRepository;
    private final SettlementItemRepository itemRepository;

    // Only one run at a time, so a manual click can't overlap the nightly job.
    private final AtomicBoolean running = new AtomicBoolean(false);

    public SettlementRun run(SettlementRun.Trigger trigger) {
        if (!running.compareAndSet(false, true)) {
            throw new IllegalStateException("A settlement run is already in progress.");
        }
        try {
            return doRun(trigger);
        } finally {
            running.set(false);
        }
    }

    private SettlementRun doRun(SettlementRun.Trigger trigger) {
        SettlementRun run = runRepository.save(new SettlementRun(trigger));

        List<WalletClient.PendingWallet> pending;
        try {
            pending = walletClient.listPending();
        } catch (RuntimeException e) {
            log.error("Settlement run {} could not list pending merchants: {}", run.getId(), e.getMessage());
            run.fail();
            return runRepository.save(run);
        }

        int settled = 0;
        int skipped = 0;
        long amountCents = 0;

        for (WalletClient.PendingWallet merchant : pending) {
            SettlementItem item = settleOne(run.getId(), merchant);
            if (item == null) {
                skipped++;
                continue;
            }
            itemRepository.save(item);
            if (item.getStatus() == SettlementItem.Status.SETTLED) {
                settled++;
                amountCents += item.getAmountCents();
            }
        }

        run.finish(pending.size() - skipped, settled, amountCents);
        log.info("Settlement run {} finished: {} of {} merchants settled, {} cents",
                run.getId(), settled, pending.size() - skipped, amountCents);
        return runRepository.save(run);
    }

    // Try one merchant up to MAX_ATTEMPTS times. Same run id every time, so the wallet applies it only once.
    private SettlementItem settleOne(UUID runId, WalletClient.PendingWallet merchant) {
        String lastError = null;

        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            try {
                WalletClient.SettleResult result = walletClient.settle(runId, merchant.userId());
                if (result.movedCents() == 0) {
                    return null; // someone else already settled this merchant, nothing left to move
                }
                return SettlementItem.settled(runId, merchant.userId(), result.movedCents(), attempt);
            } catch (RuntimeException e) {
                lastError = e.getMessage();
                log.warn("Settling merchant {} failed on attempt {}: {}", merchant.userId(), attempt, lastError);
                if (attempt < MAX_ATTEMPTS) {
                    pause(500L * attempt);
                }
            }
        }
        return SettlementItem.failed(runId, merchant.userId(), merchant.pendingCents(), MAX_ATTEMPTS, lastError);
    }

    private void pause(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}