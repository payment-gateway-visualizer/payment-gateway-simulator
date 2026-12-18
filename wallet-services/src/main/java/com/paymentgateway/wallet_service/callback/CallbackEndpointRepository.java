package com.paymentgateway.wallet_service.callback;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CallbackEndpointRepository extends JpaRepository<CallbackEndpoint, UUID> {
}