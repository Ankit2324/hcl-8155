
package com.example.backend.controller;

import com.example.backend.dto.ChatMessageRequest;
import com.example.backend.dto.ChatMessageResponse;
import com.example.backend.service.ChatService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/complaints/{complaintId}/chat")
@CrossOrigin(origins = "http://localhost:5173")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping
    public ResponseEntity<List<ChatMessageResponse>> getMessages(
            @PathVariable Long complaintId,
            Authentication authentication) {

        return ResponseEntity.ok(
                chatService.getMessages(
                        complaintId,
                        authentication.getName()
                )
        );
    }

    @PostMapping
    public ResponseEntity<ChatMessageResponse> sendMessage(
            @PathVariable Long complaintId,
            @Valid @RequestBody ChatMessageRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                chatService.sendMessage(
                        complaintId,
                        request.message(),
                        authentication.getName()
                )
        );
    }
}
