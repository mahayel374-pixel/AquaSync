package com.aquasync.service;

import com.aquasync.dto.AssignTechnicianRequest;
import com.aquasync.dto.DuplicateRequest;
import com.aquasync.dto.PriorityCalculationRequest;
import com.aquasync.dto.VerifyIssueRequest;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.entity.WaterIssue;
import com.aquasync.entity.WorkOrder;
import com.aquasync.repository.UserRepository;
import com.aquasync.repository.WaterIssueRepository;
import com.aquasync.repository.WorkOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CoordinatorService {

    private final WaterIssueRepository waterIssueRepository;
    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;

    public List<WaterIssue> getAllIssues(IssueStatus status) {
        if (status != null) {
            return waterIssueRepository.findByStatus(status);
        }
        return waterIssueRepository.findAll();
    }

    public List<User> getAllTechnicians() {
        return userRepository.findByRole(Role.TECHNICIAN);
    }

    /**
     * Find potential duplicate candidates by category, optional location text,
     * and GPS latitude/longitude radius (in meters).
     */
    public List<WaterIssue> findPotentialDuplicates(
            Long issueId,
            double radiusMeters,
            String locationFilter
    ) {
        WaterIssue target = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Water issue not found: " + issueId));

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
                    double distance = calculateDistanceMeters(
                            target.getLatitude().doubleValue(),
                            target.getLongitude().doubleValue(),
                            candidate.getLatitude().doubleValue(),
                            candidate.getLongitude().doubleValue()
                    );
                    return distance <= radiusMeters;
                })
                .sorted(Comparator.comparingDouble(candidate -> calculateDistanceMeters(
                        target.getLatitude().doubleValue(),
                        target.getLongitude().doubleValue(),
                        candidate.getLatitude().doubleValue(),
                        candidate.getLongitude().doubleValue()
                )))
                .toList();
    }

    /**
     * Keeps the existing priorityScore and priority fixed.
     * Priority only increases (+5, capped at 100) when a duplicate is linked via markAsDuplicate.
     */
    @Transactional
    public WaterIssue calculateAndUpdatePriority(Long issueId, PriorityCalculationRequest request) {
        return waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Water issue not found: " + issueId));
    }

    @Transactional
    public WorkOrder assignTechnician(Long issueId, AssignTechnicianRequest request, String coordinatorEmail) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Water issue not found: " + issueId));

        User technician = userRepository.findById(request.getTechnicianId())
                .orElseThrow(() -> new RuntimeException("Technician not found: " + request.getTechnicianId()));

        User coordinator = userRepository.findByEmail(coordinatorEmail)
                .orElseThrow(() -> new RuntimeException("Coordinator not found: " + coordinatorEmail));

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
                .status(IssueStatus.ACCEPTED)
                .build();

        return workOrderRepository.save(workOrder);
    }

    @Transactional
    public WaterIssue verifyIssue(Long issueId, VerifyIssueRequest request) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Water issue not found: " + issueId));

        if (request.isApproved()) {
            issue.setStatus(IssueStatus.RESOLVED);
        } else {
            issue.setStatus(IssueStatus.REOPENED);
            issue.setReopenCount((issue.getReopenCount() == null ? 0 : issue.getReopenCount()) + 1);
        }

        WaterIssue saved = waterIssueRepository.save(issue);
        syncDuplicatesStatus(saved);
        return saved;
    }

    @Transactional
    public WaterIssue markAsDuplicate(Long issueId, DuplicateRequest request) {
        if (issueId.equals(request.getCanonicalIssueId())) {
            throw new IllegalArgumentException("An issue cannot be marked as a duplicate of itself.");
        }

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Water issue not found: " + issueId));

        WaterIssue canonical = waterIssueRepository.findById(request.getCanonicalIssueId())
                .orElseThrow(() -> new RuntimeException("Canonical issue not found: " + request.getCanonicalIssueId()));

        // Always link to the root original issue (never chain duplicate -> duplicate)
        if (canonical.getDuplicateOf() != null) {
            canonical = canonical.getDuplicateOf();
        }

        issue.setDuplicateOf(canonical);
        issue.setStatus(IssueStatus.DUPLICATE);

        int currentCount = canonical.getAffectedCount() == null ? 1 : canonical.getAffectedCount();
        canonical.setAffectedCount(currentCount + 1);

        int boostedScore = Math.min(100, (canonical.getPriorityScore() == null ? 50 : canonical.getPriorityScore()) + 5);
        canonical.setPriorityScore(boostedScore);
        canonical.setPriority(mapScoreToPriority(boostedScore));

        waterIssueRepository.save(canonical);
        return waterIssueRepository.save(issue);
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

    private Priority mapScoreToPriority(int score) {
        if (score >= 80) return Priority.CRITICAL;
        if (score >= 60) return Priority.HIGH;
        if (score >= 35) return Priority.MEDIUM;
        return Priority.LOW;
    }

    private double calculateDistanceMeters(double lat1, double lon1, double lat2, double lon2) {
        final double EARTH_RADIUS_METERS = 6_371_000.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_METERS * c;
    }
}