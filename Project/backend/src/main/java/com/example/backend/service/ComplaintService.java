
package com.example.backend.service;

import com.example.backend.entity.Complaint;
import com.example.backend.entity.user;
import com.example.backend.repository.ComplaintRepository;
import com.example.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final EmailNotificationService emailNotificationService;
    private final PriorityDetectionService priorityDetectionService;
    private final AssignmentService assignmentService;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            EmailNotificationService emailNotificationService,
            PriorityDetectionService priorityDetectionService,
            AssignmentService assignmentService) {

        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.emailNotificationService = emailNotificationService;
        this.priorityDetectionService = priorityDetectionService;
        this.assignmentService = assignmentService;
    }

    private user getUserByEmail(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));
    }

    // Calculate SLA deadline according to priority
    private LocalDateTime calculateSlaDeadline(String priority) {

        LocalDateTime now = LocalDateTime.now();

        if (priority == null) {
            return now.plusHours(24);
        }

        return switch (priority.trim().toUpperCase()) {

            case "CRITICAL" -> now.plusHours(2);

            case "HIGH" -> now.plusHours(8);

            case "MEDIUM" -> now.plusHours(24);

            case "LOW" -> now.plusHours(72);

            default -> now.plusHours(24);
        };
    }

    // Create complaint with automatic priority, SLA and assignment
    @Transactional
    public Complaint createComplaint(
            Complaint complaint,
            String email) {

        user loggedInUser = getUserByEmail(email);

        complaint.setUser(loggedInUser);

        complaint.setStatus("PENDING");

        // Step 1: Detect priority automatically
        priorityDetectionService.detectPriority(complaint);

        // Step 2: Calculate SLA deadline
        complaint.setSlaDeadline(
                calculateSlaDeadline(complaint.getPriority())
        );

        // Step 3: Automatically assign admin
        user assignedAdmin =
                assignmentService.assignAdmin(complaint);

        complaint.setAssignedAdmin(assignedAdmin);

        // Step 4: Save complaint
        Complaint savedComplaint =
                complaintRepository.save(complaint);

        // Step 5: Notify assigned admin
        if (assignedAdmin != null) {

            notificationService.notifyUser(
                    assignedAdmin,
                    "New complaint assigned to you. Complaint ID: "
                            + savedComplaint.getId()
            );

        } else {

            notificationService.notifyAllAdmins(
                    "Complaint ID "
                            + savedComplaint.getId()
                            + " is UNASSIGNED. Department: "
                            + savedComplaint.getCategory()
            );
        }

        // Step 6: Send submission email
        emailNotificationService.sendComplaintSubmitted(
                loggedInUser,
                savedComplaint
        );

        return savedComplaint;
    }

    // Get all complaints
    public List<Complaint> getAllComplaints() {

        return complaintRepository.findAll();
    }

    // Get complaint by ID
    public Complaint getComplaintById(Long id) {

        return complaintRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Complaint not found"));
    }

    // Get complaints submitted by logged-in user
    public List<Complaint> getUserComplaintsByEmail(
            String email) {

        user loggedInUser = getUserByEmail(email);

        return complaintRepository.findByUserId(
                loggedInUser.getId()
        );
    }

    // Get complaint by ID for its owner
    public Complaint getComplaintByIdForUser(
            Long id,
            String email) {

        Complaint complaint = getComplaintById(id);

        if (complaint.getUser() == null ||
                !Objects.equals(
                        complaint.getUser().getEmail(),
                        email)) {

            throw new RuntimeException("Access denied");
        }

        return complaint;
    }

    // Update complaint status
    public Complaint updateComplaintStatus(
            Long id,
            String status) {

        Complaint complaint = getComplaintById(id);

        complaint.setStatus(status);

        Complaint updatedComplaint =
                complaintRepository.save(complaint);

        if (updatedComplaint.getUser() != null) {

            emailNotificationService.sendStatusUpdated(
                    updatedComplaint.getUser(),
                    updatedComplaint
            );
        }

        return updatedComplaint;
    }

    // Delete complaint for its owner
    public void deleteComplaintForUser(
            Long id,
            String email) {

        Complaint complaint =
                getComplaintByIdForUser(id, email);

        complaintRepository.delete(complaint);
    }
}
