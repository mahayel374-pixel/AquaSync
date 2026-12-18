
package com.aquasync.service;

import com.aquasync.entity.AffectedZone;
import com.aquasync.entity.EstimatedSeverity;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.entity.WaterIssue;

import com.aquasync.repository.UserRepository;
import com.aquasync.repository.WaterIssueRepository;
import com.aquasync.repository.WorkOrderRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class WaterIssueService {

    private final WaterIssueRepository waterIssueRepository;
    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;

    // 1. Calculate issue priority score
    public int calculatePriorityScore(
            EstimatedSeverity severity,
            AffectedZone affectedZone,
            Boolean nearCriticalFacility) {

        int severityScore = switch (
                severity != null ? severity : EstimatedSeverity.MINOR) {
            case MAJOR -> 50;
            case MODERATE -> 30;
            case MINOR -> 10;
        };

        int peopleBaseline = affectedZone != null
                ? affectedZone.getBaselinePeople() : 10;

        int zoneScore = Math.min(peopleBaseline / 5, 30);

        int facilityScore =
                Boolean.TRUE.equals(nearCriticalFacility) ? 20 : 0;

        return severityScore + zoneScore + facilityScore;
    }

    // 2. Convert score into priority
    public Priority determinePriority(int priorityScore) {

        if (priorityScore >= 80) {
            return Priority.CRITICAL;
        } else if (priorityScore >= 60) {
            return Priority.HIGH;
        } else if (priorityScore >= 35) {
            return Priority.MEDIUM;
        } else {
            return Priority.LOW;
        }
    }

    // 3. Link duplicate issue
    @Transactional
    public WaterIssue linkDuplicate(
            Long issueId, Long originalIssueId) {

        if (issueId.equals(originalIssueId)) {
            throw new IllegalArgumentException(
                    "An issue cannot be a duplicate of itself");
        }

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() ->
                        new RuntimeException("Issue not found: " + issueId));

        WaterIssue original = waterIssueRepository.findById(originalIssueId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Original issue not found: " + originalIssueId));

        issue.setDuplicateOf(original);
        issue.setStatus(IssueStatus.DUPLICATE);

        return waterIssueRepository.save(issue);
    }

    // 4. Flag a suspected fake report for review
    @Transactional
    public WaterIssue markFakeAndFreeze(Long issueId) {

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() ->
                        new RuntimeException("Issue not found: " + issueId));

        // Flag the report for coordinator review.
        // This does not automatically freeze the reporter's account.
        issue.setMarkedFake(true);

        return waterIssueRepository.save(issue);
    }

    // 5. Get technician statistics
    public Map<String, Object> getTechnicianStats(Long technicianId) {

        long totalAssigned =
                workOrderRepository.countByTechnicianId(technicianId);

        long totalResolved =
                workOrderRepository.countByTechnicianIdAndIssueStatus(
                        technicianId, IssueStatus.RESOLVED);

        long pending = totalAssigned - totalResolved;

        boolean isBusy =
                workOrderRepository.existsByTechnicianIdAndIssueStatusIn(
                        technicianId,
                        List.of(
                                IssueStatus.ACCEPTED,
                                IssueStatus.INSPECTING,
                                IssueStatus.IN_PROGRESS
                        )
                );

        boolean isAvailable = !isBusy;

        Map<String, Object> stats = new HashMap<>();

        stats.put("totalAssigned", totalAssigned);
        stats.put("totalResolved", totalResolved);
        stats.put("pending", pending);
        stats.put("isAvailable", isAvailable);

        return stats;
    }

    // 6. Get all technicians for coordinator
    public List<Map<String, Object>> getAllTechniciansForCoordinator() {

        List<User> technicians =
                userRepository.findByRole(Role.TECHNICIAN);

        return technicians.stream().map(tech -> {

            Map<String, Object> stats =
                    getTechnicianStats(tech.getId());

            boolean isAvailable =
                    Boolean.TRUE.equals(stats.get("isAvailable"));

            Map<String, Object> technician = new HashMap<>();

            technician.put("id", tech.getId());
            technician.put("name", tech.getName());
            technician.put("email", tech.getEmail());

            technician.put("status",
                    isAvailable ? "AVAILABLE" : "BUSY");

            technician.put("isAvailable", isAvailable);
            technician.put("pending", stats.get("pending"));
            technician.put("totalResolved", stats.get("totalResolved"));

            return technician;

        }).toList();
    }

    // 7. Get GeoTrack map pins
    public List<Map<String, Object>> getMapPins() {

        return waterIssueRepository.findAll().stream()

                .filter(issue ->
                        issue.getLatitude() != null &&
                        issue.getLongitude() != null)

                .map(issue -> {

                    Map<String, Object> pin = new HashMap<>();

                    pin.put("id", issue.getId());

                    pin.put("category",
                            issue.getCategory() != null
                                    ? issue.getCategory().name() : null);

                    pin.put("latitude", issue.getLatitude());
                    pin.put("longitude", issue.getLongitude());

                    pin.put("priority",
                            issue.getPriority() != null
                                    ? issue.getPriority().name() : "MEDIUM");

                    pin.put("status",
                            issue.getStatus() != null
                                    ? issue.getStatus().name() : null);

                    pin.put("address", issue.getAddress());

                    return pin;
                })

                .toList();
    }

    // 8. Find nearby water leakage reports
    public List<WaterIssue> findNearbyIssues(
            double lat, double lng, double radiusMeters) {

        if (radiusMeters <= 0) {
            throw new IllegalArgumentException(
                    "Radius must be greater than zero");
        }

        return waterIssueRepository.findAll().stream()

                .filter(issue ->
                        issue.getLatitude() != null &&
                        issue.getLongitude() != null)

                .filter(issue -> calculateDistanceMeters(
                        lat,
                        lng,
                        issue.getLatitude().doubleValue(),
                        issue.getLongitude().doubleValue()
                ) <= radiusMeters)

                .toList();
    }

    // 9. Calculate distance using Haversine formula
    private double calculateDistanceMeters(
            double lat1, double lon1,
            double lat2, double lon2) {

        final double R = 6371000;

        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2)
                * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(
                Math.sqrt(a),
                Math.sqrt(1 - a)
        );

        return R * c;
    }

    // 10. Rule-based smart water intelligence
    public Map<String, Object> getWaterIntelligence(Long issueId) {

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() ->
                        new RuntimeException("Issue not found: " + issueId));

        int baseLitersPerHour = switch (
                issue.getEstimatedSeverity() != null
                        ? issue.getEstimatedSeverity()
                        : EstimatedSeverity.MINOR) {

            case MAJOR -> 500;
            case MODERATE -> 200;
            case MINOR -> 50;
        };

        double categoryMultiplier = 1.0;

        if (issue.getCategory() != null) {
            categoryMultiplier = switch (issue.getCategory()) {
                case BURST_PIPE -> 1.5;
                case OVERFLOW -> 1.2;
                default -> 1.0;
            };
        }

        int estimatedLitersPerHour =
                (int) Math.round(
                        baseLitersPerHour * categoryMultiplier
                );

        int estimatedDailyLossLiters =
                estimatedLitersPerHour * 24;

        String recommendedSla = switch (
                issue.getPriority() != null
                        ? issue.getPriority()
                        : Priority.MEDIUM) {

            case CRITICAL -> "2 hours";
            case HIGH -> "6 hours";
            case MEDIUM -> "24 hours";
            case LOW -> "48 hours";
        };

        String actionAdvice =
                Boolean.TRUE.equals(issue.getNearCriticalFacility())
                        ? "Dispatch nearest technician immediately (near critical facility)."
                        : "Assign to next available technician based on priority queue.";

        Map<String, Object> intelligence = new HashMap<>();

        intelligence.put("issueId", issue.getId());

        intelligence.put(
                "priority",
                issue.getPriority() != null
                        ? issue.getPriority().name() : "MEDIUM"
        );

        intelligence.put(
                "estimatedLitersPerHour",
                estimatedLitersPerHour
        );

        intelligence.put(
                "estimatedDailyLossLiters",
                estimatedDailyLossLiters
        );

        intelligence.put("recommendedSla", recommendedSla);
        intelligence.put("actionAdvice", actionAdvice);

        return intelligence;
    }

    // 11. Rule-based fake report detection & verification
    public Map<String, Object> checkIssueAuthenticity(Long issueId) {

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() ->
                        new RuntimeException("Issue not found: " + issueId));

        int suspicionScore = 0;
        List<String> reasons = new ArrayList<>();

        if (Boolean.TRUE.equals(issue.getMarkedFake())) {
            suspicionScore += 50;
            reasons.add("Already flagged as suspected fake.");
        }

        if (!Boolean.TRUE.equals(issue.getDeclarationAccepted())) {
            suspicionScore += 15;
            reasons.add(
                    "Reporter did not accept the authenticity declaration."
            );
        }

        // Check repeated reports from the same reporter.
        // Nearby reports are not treated as fake-report evidence.
        if (issue.getReporter() != null && issue.getCreatedAt() != null) {

            LocalDateTime windowStart =
                    issue.getCreatedAt().minusMinutes(10);

            long recentBySameUser = waterIssueRepository.findAll().stream()

                    .filter(other ->
                            other.getReporter() != null
                            && other.getReporter().getId()
                                    .equals(issue.getReporter().getId()))

                    .filter(other ->
                            other.getCreatedAt() != null
                            && !other.getCreatedAt().isBefore(windowStart)
                            && !other.getCreatedAt().isAfter(issue.getCreatedAt()))

                    .count();

            if (recentBySameUser >= 3) {
                suspicionScore += 25;

                reasons.add(
                        "Reporter submitted " + recentBySameUser
                        + " reports within 10 minutes, including this report."
                );
            }
        }

        suspicionScore = Math.min(suspicionScore, 100);

        String riskLevel;

        if (suspicionScore >= 60) {
            riskLevel = "HIGH";
        } else if (suspicionScore >= 30) {
            riskLevel = "MEDIUM";
        } else {
            riskLevel = "LOW";
        }

        Map<String, Object> result = new HashMap<>();

        result.put("issueId", issue.getId());
        result.put("suspicionScore", suspicionScore);
        result.put("riskLevel", riskLevel);
        result.put("requiresManualReview", suspicionScore >= 30);
        result.put("reasons", reasons);

        return result;
    }
}
