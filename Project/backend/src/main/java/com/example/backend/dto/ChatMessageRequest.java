
package com.example.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatMessageRequest(
    @NotBlank(message = "Message cannot be empty")
    @Size(max = 5000, message = "Message is too long")
    String message
) {
}
