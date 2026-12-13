package com.paymentgateway.settlement_service.settlement;

import java.time.Instant;
import java.util.Map;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

// Gets a token from the auth service by logging in as the settlement client, and reuses it until it is about to expire.
@Component
public class ServiceTokenProvider {

    private final RestClient authRestClient;
    private final String clientId;
    private final String clientSecret;

    private String token;
    private Instant expiresAt = Instant.EPOCH;

    public ServiceTokenProvider(@Qualifier("authRestClient") RestClient authRestClient,
            @Value("${app.auth.client-id}") String clientId,
            @Value("${app.auth.client-secret}") String clientSecret) {
        this.authRestClient = authRestClient;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }

    public synchronized String get() {
        if (token == null || Instant.now().isAfter(expiresAt.minusSeconds(30))) {
            fetch();
        }
        return token;
    }

    private void fetch() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("scope", "settlement");

        Map<?, ?> response = authRestClient.post()
                .uri("/oauth2/token")
                .headers(h -> h.setBasicAuth(clientId, clientSecret))
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(Map.class);

        if (response == null || response.get("access_token") == null) {
            throw new IllegalStateException("The auth service did not return a token.");
        }
        token = response.get("access_token").toString();
        long seconds = ((Number) response.get("expires_in")).longValue();
        expiresAt = Instant.now().plusSeconds(seconds);
    }
}