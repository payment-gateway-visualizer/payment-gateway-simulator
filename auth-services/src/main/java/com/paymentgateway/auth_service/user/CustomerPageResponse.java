package com.paymentgateway.auth_service.user;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;

public record CustomerPageResponse(List<Item> items, int page, int size, long totalItems, int totalPages) {

    public record Item(UUID id, String name, String email) {}

    public static CustomerPageResponse from(Page<User> page) {
        List<Item> items = page.getContent().stream()
                .map(u -> new Item(u.getId(), u.getFirstName() + " " + u.getLastName(), u.getEmail()))
                .toList();
        return new CustomerPageResponse(items, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }
}