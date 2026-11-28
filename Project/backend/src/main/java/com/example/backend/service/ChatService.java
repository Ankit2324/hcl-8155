
package com.example.backend.service;

import com.example.backend.dto.ChatMessageResponse;
import com.example.backend.entity.ChatMessage;
import com.example.backend.entity.Complaint;
import com.example.backend.entity.user;
import com.example.backend.repository.ChatMessageRepository;
import com.example.backend.repository.ComplaintRepository;
import com.example.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ChatService {

    private final ChatMessageRepository chatRepository;
    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;

    public ChatService(
            ChatMessageRepository chatRepository,
            ComplaintRepository complaintRepository,
            UserRepository userRepository) {
        this.chatRepository = chatRepository;
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
    }

    private user getLoggedInUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));
    }

    private Complaint getComplaint(Long complaintId) {
        return complaintRepository.findById(complaintId)
                .orElseThrow(() ->
                        new RuntimeException("Complaint not found"));
    }

    private void checkAccess(Complaint complaint, user loggedInUser) {

        boolean isAdmin =
                "ADMIN".equalsIgnoreCase(loggedInUser.getRole());

        boolean isOwner =
                complaint.getUser() != null &&
                complaint.getUser().getId().equals(loggedInUser.getId());

        if (!isAdmin && !isOwner) {
            throw new RuntimeException("Access denied");
        }
    }

    private ChatMessageResponse toResponse(ChatMessage message) {

        user sender = message.getSender();

        return new ChatMessageResponse(
                message.getId(),
                sender.getId(),
                sender.getName(),
                sender.getRole(),
                message.getMessage(),
                message.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessages(
            Long complaintId,
            String email) {

        user loggedInUser = getLoggedInUser(email);
        Complaint complaint = getComplaint(complaintId);

        checkAccess(complaint, loggedInUser);

        return chatRepository
                .findByComplaintIdOrderByCreatedAtAsc(complaintId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ChatMessageResponse sendMessage(
            Long complaintId,
            String messageText,
            String email) {

        user loggedInUser = getLoggedInUser(email);
        Complaint complaint = getComplaint(complaintId);

        checkAccess(complaint, loggedInUser);

        if (messageText == null || messageText.trim().isEmpty()) {
            throw new RuntimeException("Message cannot be empty");
        }

        ChatMessage message = new ChatMessage();
        message.setComplaint(complaint);
        message.setSender(loggedInUser);
        message.setMessage(messageText.trim());

        ChatMessage saved = chatRepository.save(message);

        return toResponse(saved);
    }
}
