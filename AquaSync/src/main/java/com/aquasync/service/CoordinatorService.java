package com.aquasync.service;

import com.aquasync.dto.AssignTechnicianRequest;
import com.aquasync.dto.DuplicateRequest;
import com.aquasync.dto.PriorityCalculationRequest;
import com.aquasync.dto.TriageRequest;
import com.aquasync.dto.VerifyIssueRequest;
import com.aquasync.entity.IssueEvent;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.entity.WaterIssue;
import com.aquasync.entity.WorkOrder;
import com.aquasync.repository.IssueEventRepository;
import com.aquasync.repository.UserRepository;
import com.aquasync.repository.WaterIssueRepository;
import com.aquasync.repository.WorkOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CoordinatorService {

    private final WaterIssueRepository waterIssueRepository;
    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;
    private final IssueEventRepository issueEventRepository;
    private final NotificationService notificationService;
    private final WaterIssueService waterIssueService;

    @Transactional(readOnly = true)
    public List<WaterIssue> getAllIssues(IssueStatus status) {
        if (status != null) {
            return waterIssueRepository.findByStatus(status);
        }
        return waterIssueRepository.findAllByOrderByPriorityScoreDesc();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllTechnicians() {
        return waterIssueService.getAllTechniciansForCoordinator();
    }

    /**
     * Find potential duplicate candidates by category, optional location text,
     * and GPS latitude/longitude radius (in meters).
     */
    @Transactional(readOnly = true)
    public List<WaterIssue> findPotentialDuplicates(
            Long issueId,
            double radiusMeters,
            String locationFilter
    ) {
        WaterIssue target = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Water issue not found: " + issueId));

        String effectiveLocation = (locationFilter != null && !locationFilter.isBlank())
                ? locationFilter.trim()
                : null;

        List<WaterIssue> candidates = waterIssueRepository.findCandidateDuplicates(
                target.getId(),
                target.getCategory(),
                effectiveLocation,
                IssueStatus.DUPLICATE
        );

        return candidates.stream()
                .filter(candidate -> {
                    if (target.getLatitude() == null || target.getLongitude() == null
                            || candidate.getLatitude() == null || candidate.getLongitude() == null) {
                        return false;
                    }
                    double distance = waterIssueService.calculateDistanceMeters(
                            target.getLatitude().doubleValue(),
                            target.getLongitude().doubleValue(),
                            candidate.getLatitude().doubleValue(),
                            candidate.getLongitude().doubleValue()
                    );
                    return distance <= radiusMeters;
                })
                .sorted(Comparator.comparingDouble(candidate -> waterIssueService.calculateDistanceMeters(
                        target.getLatitude().doubleValue(),
                        target.getLongitude().doubleValue(),
                        candidate.getLatitude().doubleValue(),
                        candidate.getLongitude().doubleValue()
                )))
                .toList();
    }

    /**
     * Triage an issue: update priority, score, status, or authenticity flag.
     */
    @Transactional
    public WaterIssue triageIssue(Long issueId, TriageRequest request, String coordinatorEmail) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Water issue not found: " + issueId));
        User coordinator = userRepository.findByEmail(coordinatorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Coordinator not found: " + coordinatorEmail));

        IssueStatus oldStatus = issue.getStatus();
        StringBuilder changes = new StringBuilder();

        if (request.getPriority() != null) {
            issue.setPriority(request.getPriority());
            changes.append("Priority set to ").append(request.getPriority()).append(". ");
        }
        if (request.getPriorityScore() != null) {
            int clamped = Math.max(0, Math.min(100, request.getPriorityScore()));
            issue.setPriorityScore(clamped);
            if (request.getPriority() == null) {
                issue.setPriority(mapScoreToPriority(clamped));
            }
            changes.append("Score set to ").append(clamped).append(". ");
        }
        if (request.getMarkedFake() != null) {
            issue.setMarkedFake(request.getMarkedFake());
            changes.append(request.getMarkedFake() ? "Flagged for review. " : "Review flag cleared. ");
        }
        if (request.getStatus() != null && request.getStatus() != oldStatus) {
            issue.setStatus(request.getStatus());
            changes.append("Status changed ").append(oldStatus).append(" -> ").append(request.getStatus()).append(". ");
        }

        if (request.getNotes() != null && !request.getNotes().isBlank()) {
            changes.append("Note: ").append(request.getNotes().trim());
        }

        WaterIssue saved = waterIssueRepository.save(issue);
        syncDuplicatesStatus(saved);

        issueEventRepository.save(IssueEvent.builder()
                .issue(saved)
                .actor(coordinator)
                .oldStatus(oldStatus)
                .newStatus(saved.getStatus())
                .note(changes.length() > 0 ? "Triaged: " + changes.toString().trim() : "Issue triaged by coordinator.")
                .build());

        if (saved.getReporter() != null) {
            notificationService.notifyUser(
                    saved.getReporter(),
                    saved,
                    "Issue #" + saved.getId() + " Reviewed",
                    "Coordinator updated your report (priority: " + saved.getPriority() + ", status: " + saved.getStatus() + ").",
                    "STATUS_UPDATED"
            );
        }

        return saved;
    }

    /**
     * Calculate and store priorityScore and priority from
     * estimatedSeverity (1-5), estimatedAffectedPeople, and criticalFacility.
     */
    @Transactional
    public WaterIssue calculateAndUpdatePriority(Long issueId, PriorityCalculationRequest request, String coordinatorEmail) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Water issue not found: " + issueId));

        int severity = request.getEstimatedSeverity() != null ? request.getEstimatedSeverity() : 1;
        int affectedPeople = request.getEstimatedAffectedPeople() != null ? request.getEstimatedAffectedPeople() : 0;
        boolean criticalFacility = Boolean.TRUE.equals(request.getCriticalFacility());

        int score = computePriorityScore(severity, affectedPeople, criticalFacility, issue.getAffectedCount());
        issue.setPriorityScore(score);
        issue.setPriority(mapScoreToPriority(score));

        WaterIssue saved = waterIssueRepository.save(issue);

        User coordinator = coordinatorEmail != null ? userRepository.findByEmail(coordinatorEmail).orElse(null) : null;
        if (coordinator != null) {
            issueEventRepository.save(IssueEvent.builder()
                    .issue(saved)
                    .actor(coordinator)
                    .oldStatus(saved.getStatus())
                    .newStatus(saved.getStatus())
                    .note("Priority recalculated: " + saved.getPriority() + " (score " + score + ").")
                    .build());
        }

        return saved;
    }

    @Transactional
    public Map<String, Object> assignTechnician(Long issueId, AssignTechnicianRequest request, String coordinatorEmail) {
        if (request.getTechnicianId() == null) {
            throw new IllegalArgumentException("Technician ID is required.");
        }

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Water issue not found: " + issueId));

        if (issue.getStatus() == IssueStatus.DUPLICATE) {
            throw new IllegalStateException("Cannot assign a technician to a duplicate issue. Assign the canonical issue instead.");
        }
        if (issue.getStatus() == IssueStatus.RESOLVED) {
            throw new IllegalStateException("Cannot assign a technician to an already resolved issue.");
        }
        if (workOrderRepository.existsByIssueId(issueId)) {
            throw new IllegalStateException("A work order already exists for issue #" + issueId + ".");
        }

        User technician = userRepository.findById(request.getTechnicianId())
                .orElseThrow(() -> new IllegalArgumentException("Technician not found: " + request.getTechnicianId()));

        if (technician.getRole() != Role.TECHNICIAN) {
            throw new IllegalArgumentException("Selected user is not a field technician.");
        }
        if (Boolean.TRUE.equals(technician.getAccountFrozen())) {
            throw new IllegalStateException("Selected technician account is frozen.");
        }

        boolean isBusy = workOrderRepository.existsByTechnicianIdAndIssueStatusIn(
                technician.getId(),
                List.of(IssueStatus.ACCEPTED, IssueStatus.INSPECTING, IssueStatus.IN_PROGRESS)
        );
        if (isBusy) {
            throw new IllegalStateException("Technician " + technician.getName()
                    + " is currently busy with an active work order. Select an available technician.");
        }

        User coordinator = userRepository.findByEmail(coordinatorEmail)
                .orElseThrow(() -> new IllegalArgumentException("Coordinator not found: " + coordinatorEmail));

        IssueStatus oldStatus = issue.getStatus();
        if (request.getPriority() != null) {
            issue.setPriority(request.getPriority());
        }
        issue.setStatus(IssueStatus.ACCEPTED);
        waterIssueRepository.save(issue);

        syncDuplicatesStatus(issue);

        WorkOrder workOrder = WorkOrder.builder()
                .issue(issue)
                .technician(technician)
                .assignedBy(coordinator)
                .dueAt(request.getDueAt())
                .status(IssueStatus.ACCEPTED)
                .build();
        workOrder = workOrderRepository.save(workOrder);

        String note = "Assigned to technician " + technician.getName()
                + (request.getDueAt() != null ? " (due " + request.getDueAt().toLocalDate() + ")" : "")
                + (request.getNotes() != null && !request.getNotes().isBlank() ? ". Note: " + request.getNotes().trim() : ".");

        issueEventRepository.save(IssueEvent.builder()
                .issue(issue)
                .actor(coordinator)
                .oldStatus(oldStatus)
                .newStatus(IssueStatus.ACCEPTED)
                .note(note)
                .build());

        notificationService.notifyUser(
                technician,
                issue,
                "New Work Order #" + workOrder.getId(),
                "You were assigned to Issue #" + issue.getId() + " (" + issue.getCategory() + ") at " + issue.getAddress() + ".",
                "ASSIGNED"
        );
        if (issue.getReporter() != null) {
            notificationService.notifyUser(
                    issue.getReporter(),
                    issue,
                    "Technician Assigned to Report #" + issue.getId(),
                    technician.getName() + " has been assigned to inspect and resolve your report.",
                    "ASSIGNED"
            );
        }

        Map<String, Object> result = new HashMap<>();
        result.put("workOrderId", workOrder.getId());
        result.put("issueId", issue.getId());
        result.put("technicianId", technician.getId());
        result.put("technicianName", technician.getName());
        result.put("assignedByName", coordinator.getName());
        result.put("status", workOrder.getStatus().name());
        result.put("priority", issue.getPriority().name());
        result.put("dueAt", workOrder.getDueAt());
        result.put("createdAt", workOrder.getCreatedAt());
        return result;
    }

    @Transactional
    public WaterIssue verifyIssue(Long issueId, VerifyIssueRequest request, String coordinatorEmail) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Water issue not found: " + issueId));

        IssueStatus oldStatus = issue.getStatus();
        if (request.isApproved()) {
            issue.setStatus(IssueStatus.RESOLVED);
        } else {
            issue.setStatus(IssueStatus.REOPENED);
            issue.setReopenCount((issue.getReopenCount() == null ? 0 : issue.getReopenCount()) + 1);
            // If there is a work order, reopen it too
            workOrderRepository.findByIssueId(issueId).ifPresent(wo -> {
                wo.setStatus(IssueStatus.REOPENED);
                workOrderRepository.save(wo);
            });
        }

        WaterIssue saved = waterIssueRepository.save(issue);
        syncDuplicatesStatus(saved);

        User coordinator = coordinatorEmail != null ? userRepository.findByEmail(coordinatorEmail).orElse(null) : null;
        if (coordinator != null) {
            issueEventRepository.save(IssueEvent.builder()
                    .issue(saved)
                    .actor(coordinator)
                    .oldStatus(oldStatus)
                    .newStatus(saved.getStatus())
                    .note((request.isApproved() ? "Resolution verified and approved." : "Issue reopened after review.")
                            + (request.getNotes() != null && !request.getNotes().isBlank() ? " " + request.getNotes().trim() : ""))
                    .build());
        }

        if (saved.getReporter() != null) {
            notificationService.notifyUser(
                    saved.getReporter(),
                    saved,
                    request.isApproved() ? "Issue #" + saved.getId() + " Verified Resolved" : "Issue #" + saved.getId() + " Reopened",
                    request.isApproved()
                            ? "Coordinator verified your issue resolution. You may now submit feedback."
                            : "Coordinator reopened your issue for further work.",
                    "STATUS_UPDATED"
            );
        }

        return saved;
    }

    @Transactional
    public WaterIssue markAsDuplicate(Long issueId, DuplicateRequest request, String coordinatorEmail) {
        if (request.getCanonicalIssueId() == null) {
            throw new IllegalArgumentException("Canonical issue ID is required.");
        }
        return waterIssueService.linkDuplicate(issueId, request.getCanonicalIssueId(), coordinatorEmail);
    }

    private void syncDuplicatesStatus(WaterIssue originalIssue) {
        List<WaterIssue> linkedDuplicates = waterIssueRepository.findByDuplicateOfId(originalIssue.getId());
        for (WaterIssue dup : linkedDuplicates) {
            dup.setStatus(originalIssue.getStatus());
            dup.setPriority(originalIssue.getPriority());
            dup.setPriorityScore(originalIssue.getPriorityScore());
        }
        if (!linkedDuplicates.isEmpty()) {
            waterIssueRepository.saveAll(linkedDuplicates);
        }
    }

    private int computePriorityScore(int severity, int affectedPeople, boolean criticalFacility, Integer affectedCount) {
        int clampedSeverity = Math.max(1, Math.min(5, severity));
        int severityPoints = clampedSeverity * 9;

        int peoplePoints;
        if (affectedPeople >= 500) {
            peoplePoints = 30;
        } else if (affectedPeople >= 200) {
            peoplePoints = 24;
        } else if (affectedPeople >= 50) {
            peoplePoints = 18;
        } else if (affectedPeople >= 10) {
            peoplePoints = 10;
        } else {
            peoplePoints = 4;
        }

        int facilityPoints = criticalFacility ? 20 : 0;
        int extraReports = (affectedCount != null && affectedCount > 1) ? (affectedCount - 1) : 0;
        int duplicateBonus = extraReports * 5;

        return Math.min(100, severityPoints + peoplePoints + facilityPoints + duplicateBonus);
    }

    private Priority mapScoreToPriority(int score) {
        if (score >= 80) return Priority.CRITICAL;
        if (score >= 60) return Priority.HIGH;
        if (score >= 35) return Priority.MEDIUM;
        return Priority.LOW;
    }
}
