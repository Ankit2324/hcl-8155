
package com.example.backend.service;

import com.example.backend.entity.Notification;
import com.example.backend.entity.user;
import com.example.backend.repository.NotificationRepository;
import com.example.backend.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository) {

        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    // Send notification to one selected user/admin
    public void notifyUser(user recipient, String message) {

        if (recipient == null) {
            return;
        }

        Notification notification = new Notification();

        notification.setMessage(message);
        notification.setRecipient(recipient);

        notificationRepository.save(notification);
    }

    // Fallback: notify all active admins only
    public void notifyAllAdmins(String message) {

        List<user> admins = userRepository.findAll()
                .stream()
                .filter(u ->
                        "ADMIN".equalsIgnoreCase(u.getRole()))
                .filter(u -> u.isActive())
                .toList();

        for (user admin : admins) {
            notifyUser(admin, message);
        }
    }

    // Get notifications for a particular admin
    public List<Notification> getNotifications(Long adminId) {

        return notificationRepository
                .findByRecipientIdOrderByCreatedAtDesc(adminId);
    }

    // Mark notification as read
    public Notification markAsRead(Long id, Long adminId) {

        Notification notification =
                notificationRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Notification not found"
                                ));

        if (notification.getRecipient() == null ||
                !Objects.equals(
                        notification.getRecipient().getId(),
                        adminId
                )) {

            throw new RuntimeException("Access denied");
        }

        notification.setRead(true);

        return notificationRepository.save(notification);
    }
}
