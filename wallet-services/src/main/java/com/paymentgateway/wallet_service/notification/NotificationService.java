package com.paymentgateway.wallet_service.notification;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.paymentgateway.wallet_service.common.ApiException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository repository;

    @Transactional(readOnly = true)
    public NotificationListResponse list(UUID userId) {
        List<NotificationListResponse.Item> items = repository.findTop20ByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(NotificationListResponse.Item::from)
                .toList();
        return new NotificationListResponse(repository.countByUserIdAndReadAtIsNull(userId), items);
    }

    // A message that doesn't exist and one that belongs to someone else get the same 404,
    // so nobody can find out which ids exist.
    @Transactional
    public void markRead(UUID id, UUID userId) {
        repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOTIFICATION_NOT_FOUND"))
                .markRead();
    }

    @Transactional
    public void markAllRead(UUID userId) {
        repository.markAllRead(userId, Instant.now());
    }
}