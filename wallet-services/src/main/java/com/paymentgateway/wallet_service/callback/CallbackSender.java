package com.paymentgateway.wallet_service.callback;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;

import org.springframework.stereotype.Component;

import com.paymentgateway.wallet_service.common.ApiException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

// Sends ONE event to a merchant's URL, signed, and says whether it worked.
// It never throws: every problem becomes a failed Outcome, so one bad merchant cannot stop the others.
@Component
@RequiredArgsConstructor
@Slf4j
public class CallbackSender {

    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    public record Outcome(boolean success, String error) {
        static Outcome ok() {
            return new Outcome(true, null);
        }

        static Outcome failed(String error) {
            return new Outcome(false, error);
        }
    }

    private final CallbackSigner signer;
    private final CallbackUrlValidator urlValidator;

    // NEVER follows redirects: a merchant URL must not be able to bounce us to an internal address.
    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    public Outcome send(CallbackEndpoint endpoint, CallbackEvent event) {
        try {
            // Check the URL again right now. It was safe when saved, but names can start pointing elsewhere.
            String url = urlValidator.validate(endpoint.getUrl());

            long timestamp = Instant.now().getEpochSecond();
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(TIMEOUT)
                    .header("Content-Type", "application/json")
                    .header("User-Agent", "PesaPay-Callbacks/1.0")
                    .header("X-Event-Id", event.getId().toString())
                    .header("X-Timestamp", String.valueOf(timestamp))
                    .header("X-Signature", signer.sign(endpoint.getSecret(), timestamp, event.getPayload()))
                    .POST(HttpRequest.BodyPublishers.ofString(event.getPayload()))
                    .build();

            // We only need the status code, so the reply body is thrown away
            int status = client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
            if (status >= 200 && status < 300) {
                return Outcome.ok();
            }
            return Outcome.failed("HTTP " + status);

        } catch (ApiException e) {
            return Outcome.failed("URL no longer allowed");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Outcome.failed("interrupted");
        } catch (Exception e) {
            // Only the kind of error is kept, never its message, which could reveal internal addresses
            log.warn("Callback {} failed: {}", event.getId(), e.getClass().getSimpleName());
            return Outcome.failed(e.getClass().getSimpleName());
        }
    }
}