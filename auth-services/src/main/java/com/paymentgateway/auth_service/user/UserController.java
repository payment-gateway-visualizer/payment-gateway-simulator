package com.paymentgateway.auth_service.user;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/lookup")
    UserLookupResponse lookup(@Valid @RequestBody LookupRequest request) {
        return UserLookupResponse.from(userService.findCustomer(request.identifier()));
    }

        @GetMapping("/customers")
    CustomerPageResponse customers(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return CustomerPageResponse.from(userService.listCustomers(page, size));
    }
}