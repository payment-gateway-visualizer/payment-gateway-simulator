package com.paymentgateway.wallet_service.callback;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonInclude;

// The secret is filled in only right after the endpoint is first created. Every other reply leaves it out.
@JsonInclude(JsonInclude.Include.NON_NULL)
public record CallbackEndpointResponse(String url, Instant updatedAt, String secret) {

    public static CallbackEndpointResponse from(CallbackEndpoint endpoint, String secretShownOnce) {
        return new CallbackEndpointResponse(endpoint.getUrl(), endpoint.getUpdatedAt(), secretShownOnce);
    }

    // A record prints all its fields by default. This keeps the secret out of any log line.
    @Override
    public String toString() {
        return "CallbackEndpointResponse[url=" + url + "]";
    }
}