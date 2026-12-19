package com.aquasync.config;

import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        // Keep only the single bootstrap Admin account so you can create
        // real Coordinators and Technicians live from the Admin Dashboard.
        seedUser("System Admin", "admin@aquasync.com", "pass123", Role.ADMIN);
    }

    private void seedUser(String name, String email, String rawPassword, Role role) {
        if (!userRepository.existsByEmail(email)) {
            User user = User.builder()
                    .name(name)
                    .email(email)
                    .passwordHash(passwordEncoder.encode(rawPassword))
                    .role(role)
                    .build();
            userRepository.save(user);
            System.out.println("Seeded bootstrap user: " + email + " (" + role + ")");
        }
    }
}