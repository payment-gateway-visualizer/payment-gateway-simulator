package com.paymentgateway.wallet_service.notification;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    // Used so the same message is never written twice for one person and one payment
    boolean existsByUserIdAndRequestIdAndType(UUID userId, UUID requestId, Notification.Type type);
}