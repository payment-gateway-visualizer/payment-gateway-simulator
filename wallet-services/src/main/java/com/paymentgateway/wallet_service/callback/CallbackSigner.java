package com.paymentgateway.wallet_service.callback;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Component;

// Proves a message really came from PesaPay. The merchant repeats the same calculation with the secret
// we gave them. If the result matches the signature we sent, the message is genuine and unchanged.
@Component
public class CallbackSigner {

    private static final String ALGORITHM = "HmacSHA256";

    // The timestamp is part of the signed text, so an attacker can't replay an old message later
    // (the merchant rejects timestamps that are too old).
    public String sign(String secret, long timestampSeconds, String payload) {
        String signedText = timestampSeconds + "." + payload;
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            byte[] hash = mac.doFinal(signedText.getBytes(StandardCharsets.UTF_8));
            return "sha256=" + HexFormat.of().formatHex(hash);
        } catch (GeneralSecurityException e) {
            // HmacSHA256 exists in every Java, so this should never happen
            throw new IllegalStateException("Could not sign callback", e);
        }
    }
}