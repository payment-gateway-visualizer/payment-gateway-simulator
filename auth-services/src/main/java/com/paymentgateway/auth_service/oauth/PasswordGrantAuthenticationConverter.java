package com.paymentgateway.auth_service.oauth;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.endpoint.OAuth2ParameterNames;
import org.springframework.security.web.authentication.AuthenticationConverter;
import org.springframework.util.StringUtils;

import jakarta.servlet.http.HttpServletRequest;

// Reads a token request and, if it is grant_type=password, turns it into a PasswordGrantAuthenticationToken.
// Any other kind of request returns null, so the normal converters handle it.
public class PasswordGrantAuthenticationConverter implements AuthenticationConverter {

    @Override
    public Authentication convert(HttpServletRequest request) {
        String grantType = request.getParameter(OAuth2ParameterNames.GRANT_TYPE);
        if (!"password".equals(grantType)) {
            return null;
        }

        // The website was already identified by the client-authentication filter
        Authentication clientPrincipal = SecurityContextHolder.getContext().getAuthentication();

         String username = single(request, "username");
         String password = single(request, "password");

        Set<String> scopes = new HashSet<>();
        String scope = request.getParameter(OAuth2ParameterNames.SCOPE);
        if (StringUtils.hasText(scope)) {
            scopes.addAll(Arrays.asList(scope.trim().split("\\s+")));
        }

        return new PasswordGrantAuthenticationToken(username, password, scopes, clientPrincipal);
    }

    // The parameter must be present exactly once and not blank
    private static String single(HttpServletRequest request, String name) {
        String[] values = request.getParameterValues(name);
        if (values == null || values.length != 1 || !StringUtils.hasText(values[0])) {
            throw new OAuth2AuthenticationException(OAuth2ErrorCodes.INVALID_REQUEST);
        }
        return values[0];
    }
}
