package com.paymentgateway.wallet_service.callback;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.paymentgateway.wallet_service.common.ApiException;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

// Merchant only (see SecurityConfig). A merchant can only ever reach their own endpoint, because the
// merchant id comes from the signed token and never from the request.
@RestController
@RequestMapping("/api/v1/callbacks/endpoint")
@RequiredArgsConstructor
public class CallbackEndpointController {

    private final CallbackEndpointService service;

    // Register or change the callback URL. The secret appears in the reply only the first time.
    @PutMapping
    CallbackEndpointResponse register(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody RegisterEndpointRequest request) {
        UUID merchantId = UUID.fromString(jwt.getSubject());
        CallbackEndpointService.Registration result = service.register(merchantId, request.url());
        return CallbackEndpointResponse.from(result.endpoint(), result.secretShownOnce());
    }

    // Show the current URL. The secret is never returned here.
    @GetMapping
    CallbackEndpointResponse current(@AuthenticationPrincipal Jwt jwt) {
        UUID merchantId = UUID.fromString(jwt.getSubject());
        return service.find(merchantId)
                .map(endpoint -> CallbackEndpointResponse.from(endpoint, null))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CALLBACK_ENDPOINT_NOT_FOUND"));
    }
}