package com.paymentgateway.wallet_service.callback;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterEndpointRequest(@NotBlank @Size(max = 500) String url) {
}