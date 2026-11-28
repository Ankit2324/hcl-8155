
package com.example.backend.dto;

import java.time.LocalDateTime;

public record ChatMessageResponse(
    Long id,
    Long senderId,
    String senderName,
    String senderRole,
    String message,
    LocalDateTime createdAt
) {
}
