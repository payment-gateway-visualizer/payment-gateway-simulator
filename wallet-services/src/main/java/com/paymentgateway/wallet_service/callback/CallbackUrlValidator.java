package com.paymentgateway.wallet_service.callback;

import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.paymentgateway.wallet_service.common.ApiException;

// A merchant types the callback URL, so it is untrusted input. Without these checks a merchant could
// point it at our own internal services (SSRF) and make the wallet call them for them.
@Component
public class CallbackUrlValidator {

    private static final int MAX_LENGTH = 500;

    // Local testing only: allows http and internal addresses. Never true in production.
    private final boolean devMode;

    public CallbackUrlValidator(@Value("${app.callbacks.dev-mode:false}") boolean devMode) {
        this.devMode = devMode;
    }

    // Returns the cleaned URL, or throws 400 INVALID_CALLBACK_URL
    public String validate(String raw) {
        if (raw == null || raw.isBlank() || raw.length() > MAX_LENGTH) {
            throw invalid();
        }

        URI uri;
        try {
            uri = new URI(raw.trim());
        } catch (URISyntaxException e) {
            throw invalid();
        }

        boolean https = "https".equalsIgnoreCase(uri.getScheme());
        boolean http = "http".equalsIgnoreCase(uri.getScheme());
        if (!https && !(http && devMode)) {
            throw invalid(); // plain http only while developing
        }
        if (uri.getHost() == null || uri.getUserInfo() != null) {
            throw invalid(); // needs a host, and no user:password@ in the address
        }
        if (!devMode) {
            rejectInternalAddresses(uri.getHost());
        }
        return uri.toString();
    }

    // Looks up every address the host name points to, and refuses if any is internal
    private void rejectInternalAddresses(String host) {
        InetAddress[] addresses;
        try {
            addresses = InetAddress.getAllByName(host);
        } catch (UnknownHostException e) {
            throw invalid();
        }
        for (InetAddress address : addresses) {
            if (isInternal(address)) {
                throw invalid();
            }
        }
    }

    private static boolean isInternal(InetAddress a) {
        if (a.isAnyLocalAddress() || a.isLoopbackAddress() || a.isLinkLocalAddress()
                || a.isSiteLocalAddress() || a.isMulticastAddress()) {
            return true;
        }
        byte[] b = a.getAddress();
        if (b.length == 4) {
            return (b[0] & 0xFF) == 100 && (b[1] & 0xC0) == 64; // 100.64.0.0/10, carrier-grade NAT
        }
        return (b[0] & 0xFE) == 0xFC; // IPv6 private range fc00::/7
    }

    private static ApiException invalid() {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CALLBACK_URL");
    }
}