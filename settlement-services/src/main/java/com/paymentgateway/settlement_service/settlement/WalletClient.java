package com.paymentgateway.settlement_service.settlement;

import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

// The only place the settlement service talks to the wallet. It never touches the wallet's database.
@Component
public class WalletClient {

    private static final String BASE = "/api/v1/internal/settlements";

    // These records match the wallet's JSON exactly, field name for field name.
    public record PendingWallet(UUID userId, long pendingCents) {}

    public record SettleResult(UUID userId, long movedCents, boolean alreadyApplied) {}

    public record PendingList(List<PendingWallet> items) {}

    public record SettleRequest(UUID runId, UUID merchantId) {}

    private final RestClient walletRestClient;
    private final ServiceTokenProvider tokens;

    public WalletClient(@Qualifier("walletRestClient") RestClient walletRestClient,
            ServiceTokenProvider tokens) {
        this.walletRestClient = walletRestClient;
        this.tokens = tokens;
    }

    // Which merchants have money waiting
    public List<PendingWallet> listPending() {
        PendingList response = walletRestClient.get()
                .uri(BASE + "/pending")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokens.get())
                .retrieve()
                .body(PendingList.class);
        return response == null ? List.of() : response.items();
    }

    // Settle one merchant in one run. The wallet applies it only once per run, so sending it again is safe.
    public SettleResult settle(UUID runId, UUID merchantId) {
        return walletRestClient.post()
                .uri(BASE)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokens.get())
                .contentType(MediaType.APPLICATION_JSON)
                .body(new SettleRequest(runId, merchantId))
                .retrieve()
                .body(SettleResult.class);
    }
}