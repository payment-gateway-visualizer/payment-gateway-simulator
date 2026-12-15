package com.paymentgateway.auth_service.user;

import java.util.Locale;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.paymentgateway.auth_service.common.ApiException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // Finds a CUSTOMER by email or phone, cleaned the same way registration cleans them.
    public User findCustomer(String identifier) {
        String value = identifier.trim();
        Optional<User> found = value.contains("@")
                ? userRepository.findByEmail(value.toLowerCase(Locale.ROOT))
                : userRepository.findByPhone(value.replace(" ", ""));

        // Merchants and admins can't be asked for money, so they count as "not found"
        return found
                .filter(user -> user.getRole() == Role.CUSTOMER)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CUSTOMER_NOT_FOUND"));
    }
        // One page of customers, sorted by name. The size is capped so nobody can ask for a million rows.
    public Page<User> listCustomers(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        return userRepository.findByRole(Role.CUSTOMER,
                PageRequest.of(safePage, safeSize, Sort.by("firstName", "lastName", "id")));
    }
}