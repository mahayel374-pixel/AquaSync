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

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class WaterIssueService {

    private final WaterIssueRepository waterIssueRepository;
    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;

    public int calculatePriorityScore(EstimatedSeverity severity,
                                      AffectedZone affectedZone,
                                      Boolean nearCriticalFacility) {
        int severityScore = switch (severity != null ? severity : EstimatedSeverity.MINOR) {
            case MAJOR -> 50;
            case MODERATE -> 30;
            case MINOR -> 10;
        };

        int peopleBaseline = affectedZone != null ? affectedZone.getBaselinePeople() : 10;
        int zoneScore = Math.min(peopleBaseline / 5, 30);
        int facilityScore = Boolean.TRUE.equals(nearCriticalFacility) ? 20 : 0;

        return severityScore + zoneScore + facilityScore;
    }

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

    public WaterIssue linkDuplicate(Long issueId, Long originalIssueId) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Issue not found: " + issueId));
        WaterIssue original = waterIssueRepository.findById(originalIssueId)
                .orElseThrow(() -> new RuntimeException("Original issue not found: " + originalIssueId));

        issue.setDuplicateOf(original);
        issue.setStatus(IssueStatus.DUPLICATE);
        return waterIssueRepository.save(issue);
    }

    public WaterIssue markFakeAndFreeze(Long issueId) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Issue not found: " + issueId));

        issue.setMarkedFake(true);

        User reporter = issue.getReporter();
        int penalties = (reporter.getPenaltyCount() != null ? reporter.getPenaltyCount() : 0) + 1;
        reporter.setPenaltyCount(penalties);
        reporter.setAccountFrozen(true);
        reporter.setFreezeReason("Fake water issue report #" + issue.getId());

        userRepository.save(reporter);
        return waterIssueRepository.save(issue);
    }

    public Map<String, Object> getTechnicianStats(Long technicianId) {
        long totalAssigned = workOrderRepository.countByTechnicianId(technicianId);
        long totalResolved = workOrderRepository.countByTechnicianIdAndIssueStatus(technicianId, IssueStatus.RESOLVED);
        long pending = totalAssigned - totalResolved;

        boolean isBusy = workOrderRepository.existsByTechnicianIdAndIssueStatusIn(
                technicianId,
                List.of(IssueStatus.ACCEPTED, IssueStatus.INSPECTING, IssueStatus.IN_PROGRESS)
        );
        boolean isAvailable = !isBusy;

        return Map.of(
                "totalAssigned", totalAssigned,
                "totalResolved", totalResolved,
                "pending", pending,
                "isAvailable", isAvailable
        );
    }

    public List<Map<String, Object>> getAllTechniciansForCoordinator() {
        List<User> technicians = userRepository.findByRole(Role.TECHNICIAN);

        return technicians.stream().map(tech -> {
            Map<String, Object> stats = getTechnicianStats(tech.getId());
            boolean isAvailable = Boolean.TRUE.equals(stats.get("isAvailable"));

            return Map.<String, Object>of(
                    "id", tech.getId(),
                    "name", tech.getName(),
                    "email", tech.getEmail(),
                    "status", isAvailable ? "AVAILABLE" : "BUSY",
                    "isAvailable", isAvailable,
                    "pending", stats.get("pending"),
                    "totalResolved", stats.get("totalResolved")
            );
        }).toList();
    }
}