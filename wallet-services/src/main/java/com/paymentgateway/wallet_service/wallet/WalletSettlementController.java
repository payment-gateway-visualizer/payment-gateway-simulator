package com.paymentgateway.wallet_service.wallet;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;

// For the settlement service only. Customers and merchants cannot reach these.
@RestController
@RequestMapping("/api/v1/internal/settlements")
@RequiredArgsConstructor
public class WalletSettlementController {

    private final WalletSettlementService settlementService;

    public record SettleRequest(@NotNull UUID runId, @NotNull UUID merchantId) {}

    public record PendingListResponse(List<WalletSettlementService.PendingWallet> items) {}

    // Merchants with money waiting
    @GetMapping("/pending")
    public PendingListResponse pending() {
        return new PendingListResponse(settlementService.listPending());
    }

    // Settle one merchant in one run. Safe to send twice.
    @PostMapping
    public WalletSettlementService.SettleResult settle(@Valid @RequestBody SettleRequest request) {
        return settlementService.settle(request.runId(), request.merchantId());
    }
}
