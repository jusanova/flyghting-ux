package com.learning.airline_reservation_system.web.controllers;

import com.learning.airline_reservation_system.application.services.activity.ActivityService;
import com.learning.airline_reservation_system.application.services.user.UserService;
import com.learning.airline_reservation_system.persistence.dtos.user.ActivityDTO;
import com.learning.airline_reservation_system.persistence.dtos.user.AdminUserDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Read-only overview for administrators. Access is limited to ROLE_ADMIN in SecurityConfig. */
@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserService userService;
    private final ActivityService activityService;

    @GetMapping("/users")
    public List<AdminUserDTO> users() {
        return userService.listForAdmin();
    }

    @GetMapping("/activity")
    public List<ActivityDTO> activity(@RequestParam(defaultValue = "50") int limit) {
        return activityService.latest(limit);
    }
}
