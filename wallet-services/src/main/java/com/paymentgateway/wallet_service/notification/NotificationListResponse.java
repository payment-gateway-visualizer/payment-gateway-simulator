package com.paymentgateway.wallet_service.notification;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record NotificationListResponse(long unreadCount, List<Item> items) {

    // requestId says which payment the message is about, so the app can look up the people involved
    public record Item(UUID id, UUID requestId, Notification.Type type, String message, Instant createdAt,
            boolean read) {

        static Item from(Notification n) {
            return new Item(n.getId(), n.getRequestId(), n.getType(), n.getMessage(), n.getCreatedAt(),
                    n.getReadAt() != null);
        }
    }
}