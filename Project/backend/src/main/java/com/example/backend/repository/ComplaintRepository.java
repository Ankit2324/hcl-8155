
package com.example.backend.repository;

import com.example.backend.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ComplaintRepository
        extends JpaRepository<Complaint, Long> {

    // Get complaints submitted by a particular user
    List<Complaint> findByUserId(Long userId);

    // Get complaints assigned to a particular admin
    List<Complaint> findByAssignedAdmin_Id(Long adminId);

    // Count unresolved complaints assigned to an admin
    long countByAssignedAdmin_IdAndStatusIn(
            Long adminId,
            List<String> statuses
    );

    // Find complaints whose SLA deadline has expired
    List<Complaint> findBySlaDeadlineBeforeAndStatusInAndEscalatedFalse(
            LocalDateTime currentTime,
            List<String> statuses
    );
}
