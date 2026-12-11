
package com.example.backend.service;

import com.example.backend.entity.Complaint;
import com.example.backend.entity.user;
import com.example.backend.repository.ComplaintRepository;
import com.example.backend.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

@Service
public class AssignmentService {

    private final UserRepository userRepository;
    private final ComplaintRepository complaintRepository;

    private static final List<String> ACTIVE_STATUSES =
            List.of("PENDING", "IN_PROGRESS");

    public AssignmentService(
            UserRepository userRepository,
            ComplaintRepository complaintRepository) {

        this.userRepository = userRepository;
        this.complaintRepository = complaintRepository;
    }

    public user assignAdmin(Complaint complaint) {

        String department =
                getDepartment(complaint.getCategory());

        List<user> admins =
                userRepository
                    .findByRoleAndDepartmentIgnoreCaseAndActiveTrue(
                            "ADMIN",
                            department
                    );

        if (admins.isEmpty()) {
            return null;
        }

        return admins.stream()
                .min(
                    Comparator
                        .comparingLong((user admin) ->
                            complaintRepository
                                .countByAssignedAdmin_IdAndStatusIn(
                                    admin.getId(),
                                    ACTIVE_STATUSES
                                )
                        )
                        .thenComparing(user::getId)
                )
                .orElse(null);
    }

    private String getDepartment(String category) {

        if (category == null) {
            return "GENERAL";
        }

        return switch (category.trim().toLowerCase()) {

            case "technical" -> "TECHNICAL";

            case "infrastructure" -> "MAINTENANCE";

            case "service" -> "SERVICE";

            case "general", "other" -> "GENERAL";

            default -> "GENERAL";
        };
    }
}
