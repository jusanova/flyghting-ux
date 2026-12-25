package com.learning.airline_reservation_system.application.services.activity;

import com.learning.airline_reservation_system.persistence.dtos.user.ActivityDTO;
import com.learning.airline_reservation_system.persistence.entities.activity.ActivityLog;
import com.learning.airline_reservation_system.persistence.entities.activity.ActivityType;
import com.learning.airline_reservation_system.persistence.entities.user.AppUser;
import com.learning.airline_reservation_system.persistence.repositories.ActivityLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ActivityService {

    private final ActivityLogRepository repository;

    @Transactional
    public void log(ActivityType action, AppUser user, String details) {
        ActivityLog entry = new ActivityLog();
        entry.setAction(action);
        entry.setUser(user);
        entry.setDetails(details);
        repository.save(entry);
    }

    @Transactional(readOnly = true)
    public List<ActivityDTO> latest(int limit) {
        return repository.findAllByOrderByIdDesc(PageRequest.of(0, Math.clamp(limit, 1, 200))).stream()
                .map(a -> new ActivityDTO(
                        a.getId(),
                        a.getAction().name(),
                        a.getUser() == null ? null : a.getUser().getEmail(),
                        a.getDetails(),
                        a.getCreatedAt()))
                .toList();
    }
}
