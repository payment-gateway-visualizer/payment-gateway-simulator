package com.paymentgateway.wallet_service.callback;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

// A merchant's registered "doorbell": where we send callbacks, and the secret we sign them with.
// There is no @ToString on purpose, so the secret can never end up in a log line by accident.
@Entity
@Table(name = "callback_endpoints")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CallbackEndpoint {

    @Id
    @Column(name = "merchant_id", nullable = false, updatable = false)
    private UUID merchantId;

    @Column(nullable = false, length = 500)
    private String url;

    @Column(nullable = false, length = 64)
    private String secret;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public CallbackEndpoint(UUID merchantId, String url, String secret) {
        this.merchantId = merchantId;
        this.url = url;
        this.secret = secret;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    // The merchant moved their doorbell. The secret stays the same.
    public void changeUrl(String url) {
        this.url = url;
        this.updatedAt = Instant.now();
    }
}