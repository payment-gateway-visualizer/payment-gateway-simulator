package com.paymentgateway.wallet_service.notification;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    // Used so the same message is never written twice for one person and one payment
    boolean existsByUserIdAndRequestIdAndType(UUID userId, UUID requestId, Notification.Type type);

    // The bell shows the 20 newest messages for this person
    List<Notification> findTop20ByUserIdOrderByCreatedAtDesc(UUID userId);

    // The number on the badge
    long countByUserIdAndReadAtIsNull(UUID userId);

    // Looks the message up by id AND owner, so nobody can open someone else's message
    Optional<Notification> findByIdAndUserId(UUID id, UUID userId);

    // One UPDATE marks all of this person's unread messages as read
    @Modifying
    @Query("update Notification n set n.readAt = :now where n.userId = :userId and n.readAt is null")
    int markAllRead(@Param("userId") UUID userId, @Param("now") Instant now);
}