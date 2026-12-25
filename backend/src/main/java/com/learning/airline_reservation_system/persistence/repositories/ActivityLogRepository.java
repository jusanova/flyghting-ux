package com.learning.airline_reservation_system.persistence.repositories;

import com.learning.airline_reservation_system.persistence.entities.activity.ActivityLog;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {

    @EntityGraph(attributePaths = "user")
    List<ActivityLog> findAllByOrderByIdDesc(Pageable pageable);
}
