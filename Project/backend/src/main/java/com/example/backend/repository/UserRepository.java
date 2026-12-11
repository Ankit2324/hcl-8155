
package com.example.backend.repository;

import com.example.backend.entity.user;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<user, Long> {

    Optional<user> findByEmail(String email);

    boolean existsByEmail(String email);

    List<user> findByRoleAndDepartmentIgnoreCaseAndActiveTrue(
            String role,
            String department
    );
}
