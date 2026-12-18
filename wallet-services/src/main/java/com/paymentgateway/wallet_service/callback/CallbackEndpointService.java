package com.paymentgateway.wallet_service.callback;

import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CallbackEndpointService {

    private static final int SECRET_BYTES = 32; // 256 bits, written as 64 hex characters

    private final CallbackEndpointRepository repository;
    private final CallbackUrlValidator urlValidator;
    private final SecureRandom random = new SecureRandom();

    // secretShownOnce is filled only when the endpoint is brand new. After that we never reveal it again.
    public record Registration(CallbackEndpoint endpoint, String secretShownOnce) {}

    // First time: save the URL and make a secret. Later: only the URL changes, the secret stays.
    @Transactional
    public Registration register(UUID merchantId, String url) {
        String cleanUrl = urlValidator.validate(url);

        Optional<CallbackEndpoint> existing = repository.findById(merchantId);
        if (existing.isPresent()) {
            existing.get().changeUrl(cleanUrl);
            return new Registration(existing.get(), null);
        }

        String secret = newSecret();
        CallbackEndpoint created = repository.save(new CallbackEndpoint(merchantId, cleanUrl, secret));
        return new Registration(created, secret);
    }

    @Transactional(readOnly = true)
    public Optional<CallbackEndpoint> find(UUID merchantId) {
        return repository.findById(merchantId);
    }

    private String newSecret() {
        byte[] bytes = new byte[SECRET_BYTES];
        random.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }
}