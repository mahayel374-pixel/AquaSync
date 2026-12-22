package com.aquasync.config;

import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.seed.enabled:true}")
    private boolean seedEnabled;

    @Value("${app.admin.seed.name:System Admin}")
    private String adminName;

    @Value("${app.admin.seed.email:admin@aquasync.com}")
    private String adminEmail;

    @Value("${app.admin.seed.password:}")
    private String adminPassword;

    @Override
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }

        String normalizedEmail = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            // Existing admin account preserved — never overwrite an existing password.
            return;
        }

        if (adminPassword == null || adminPassword.isBlank()) {
            log.warn("Bootstrap admin '{}' does not exist and APP_ADMIN_SEED_PASSWORD is not set; skipping admin seed.",
                    normalizedEmail);
            return;
        }

        User user = User.builder()
                .name(adminName.trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .role(Role.ADMIN)
                .build();
        userRepository.save(user);
        log.info("Seeded bootstrap admin account: {} (ADMIN)", normalizedEmail);
    }
}
