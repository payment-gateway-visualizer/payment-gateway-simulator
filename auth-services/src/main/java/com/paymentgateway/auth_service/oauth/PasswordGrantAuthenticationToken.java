package com.paymentgateway.auth_service.oauth;

import java.util.Collections;
import java.util.Set;

import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.AuthorizationGrantType;

// The request "sign this person in with their email and password".
// It is not trusted yet: the provider checks it and produces the tokens.
public class PasswordGrantAuthenticationToken extends AbstractAuthenticationToken {

    public static final AuthorizationGrantType PASSWORD = new AuthorizationGrantType("password");

    private final String username;
    private final String password;
    private final Set<String> scopes;
    private final Authentication clientPrincipal;

    public PasswordGrantAuthenticationToken(String username, String password, Set<String> scopes,
            Authentication clientPrincipal) {
        super(Collections.emptyList());
        this.username = username;
        this.password = password;
        this.scopes = Collections.unmodifiableSet(scopes);
        this.clientPrincipal = clientPrincipal;
        setAuthenticated(false);
    }

    public String getUsername() {
        return username;
    }

    public String getPassword() {
        return password;
    }

    public Set<String> getScopes() {
        return scopes;
    }

    // The client (the website) that is asking, already checked by its id and secret.
    @Override
    public Object getPrincipal() {
        return clientPrincipal;
    }

    @Override
    public Object getCredentials() {
        return null; // never expose the password through the generic Authentication API
    }
}
