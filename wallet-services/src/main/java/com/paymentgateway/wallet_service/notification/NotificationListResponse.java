package com.paymentgateway.wallet_service.notification;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record NotificationListResponse(long unreadCount, List<Item> items) {

    public record Item(UUID id, Notification.Type type, String message, Instant createdAt, boolean read) {

        static Item from(Notification n) {
            return new Item(n.getId(), n.getType(), n.getMessage(), n.getCreatedAt(), n.getReadAt() != null);
        }
    }
}