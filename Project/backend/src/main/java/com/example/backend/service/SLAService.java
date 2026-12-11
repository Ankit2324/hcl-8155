
package com.example.backend.service;

import com.example.backend.entity.Complaint;
import com.example.backend.repository.ComplaintRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SLAService {

    private final ComplaintRepository complaintRepository;
    private final NotificationService notificationService;

    public SLAService(
            ComplaintRepository complaintRepository,
            NotificationService notificationService) {

        this.complaintRepository = complaintRepository;
        this.notificationService = notificationService;
    }

    // Check expired complaints every 1 minute
    @Scheduled(fixedRate = 60000)
    @Transactional
    public void checkAndEscalateComplaints() {

        LocalDateTime now = LocalDateTime.now();

        List<String> activeStatuses =
                List.of("PENDING", "IN_PROGRESS");

        List<Complaint> expiredComplaints =
                complaintRepository
                        .findBySlaDeadlineBeforeAndStatusInAndEscalatedFalse(
                                now,
                                activeStatuses
                        );

        for (Complaint complaint : expiredComplaints) {

            complaint.setEscalated(true);
            complaint.setEscalatedAt(now);

            complaint.setEscalationReason(
                    "SLA deadline exceeded. Complaint requires immediate attention."
            );

            complaintRepository.save(complaint);

            if (complaint.getAssignedAdmin() != null) {

                notificationService.notifyUser(
                        complaint.getAssignedAdmin(),
                        "SLA ESCALATION: Complaint ID "
                                + complaint.getId()
                                + " has exceeded its deadline."
                );

            } else {

                notificationService.notifyAllAdmins(
                        "UNASSIGNED SLA ESCALATION: Complaint ID "
                                + complaint.getId()
                                + " has exceeded its deadline."
                );
            }
        }
    }
}
