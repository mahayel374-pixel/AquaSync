
package com.aquasync.controller;

import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.repository.UserRepository;

import lombok.Data;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    // 1. Get all users
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllUsers() {

        List<Map<String, Object>> users =
                userRepository.findAll().stream()
                        .map(u -> Map.<String, Object>of(
                                "id", u.getId(),
                                "name", u.getName(),
                                "email", u.getEmail(),
                                "role", u.getRole().name()
                        ))
                        .toList();

        return ResponseEntity.ok(users);
    }

    // 2. Create staff account
    @PostMapping
    public ResponseEntity<?> createStaff(
            @RequestBody CreateStaffRequest request) {

        if (request.getName() == null ||
                request.getName().isBlank() ||
                request.getEmail() == null ||
                request.getEmail().isBlank() ||
                request.getPassword() == null ||
                request.getPassword().length() < 6 ||
                request.getRole() == null) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "All fields are required (password min 6 chars)."
                    ));
        }

        if (request.getRole() != Role.COORDINATOR &&
                request.getRole() != Role.TECHNICIAN) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "Only COORDINATOR or TECHNICIAN accounts can be created here."
                    ));
        }

        String email = request.getEmail()
                .trim()
                .toLowerCase();

        if (!email.endsWith("@aquasync.com")) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "Staff email must end with @aquasync.com."
                    ));
        }

        if (userRepository.existsByEmail(email)) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "error",
                            "Email already exists."
                    ));
        }

        User user = User.builder()
                .name(request.getName().trim())
                .email(email)
                .passwordHash(
                        passwordEncoder.encode(request.getPassword())
                )
                .role(request.getRole())
                .build();

        user = userRepository.save(user);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of(
                        "id", user.getId(),
                        "name", user.getName(),
                        "email", user.getEmail(),
                        "role", user.getRole().name()
                ));
    }

    // 3. Delete user
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(
            @PathVariable Long id) {

        if (!userRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        userRepository.deleteById(id);

        return ResponseEntity.ok(
                Map.of("message", "User deleted.")
        );
    }

    // Request DTO
    @Data
    public static class CreateStaffRequest {
        private String name;
        private String email;
        private String password;
        private Role role;
    }
}
