package com.aquasync.service;

import com.aquasync.dto.IssueDetailResponse;
import com.aquasync.dto.PageResponse;
import com.aquasync.entity.AffectedZone;
import com.aquasync.entity.EstimatedSeverity;
import com.aquasync.entity.Feedback;
import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueEvent;
import com.aquasync.entity.IssueMedia;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import com.aquasync.entity.Resolution;
import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.entity.WaterIssue;
import com.aquasync.entity.WorkOrder;
import com.aquasync.repository.FeedbackRepository;
import com.aquasync.repository.IssueEventRepository;
import com.aquasync.repository.IssueMediaRepository;
import com.aquasync.repository.ResolutionRepository;
import com.aquasync.repository.UserRepository;
import com.aquasync.repository.WaterIssueRepository;
import com.aquasync.repository.WorkOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WaterIssueService {

    private final WaterIssueRepository waterIssueRepository;
    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;
    private final IssueMediaRepository issueMediaRepository;
    private final IssueEventRepository issueEventRepository;
    private final ResolutionRepository resolutionRepository;
    private final FeedbackRepository feedbackRepository;
    private final NotificationService notificationService;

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

        return Math.min(100, severityScore + zoneScore + facilityScore);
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
    public WaterIssue linkDuplicate(Long issueId, Long originalIssueId) {
        return linkDuplicate(issueId, originalIssueId, null);
    }

    @Transactional
    public WaterIssue linkDuplicate(Long issueId, Long originalIssueId, String actorEmail) {
        if (issueId.equals(originalIssueId)) {
            throw new IllegalArgumentException("An issue cannot be a duplicate of itself");
        }

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Issue not found: " + issueId));

        WaterIssue original = waterIssueRepository.findById(originalIssueId)
                .orElseThrow(() -> new IllegalArgumentException("Original issue not found: " + originalIssueId));

        // Always link to root canonical issue (avoid chains)
        while (original.getDuplicateOf() != null) {
            original = original.getDuplicateOf();
        }
        if (original.getId().equals(issue.getId())) {
            throw new IllegalArgumentException("Circular duplicate relationship is not allowed.");
        }

        IssueStatus oldStatus = issue.getStatus();
        issue.setDuplicateOf(original);
        issue.setStatus(IssueStatus.DUPLICATE);

        int currentCount = original.getAffectedCount() == null ? 1 : original.getAffectedCount();
        original.setAffectedCount(currentCount + 1);
        int boostedScore = Math.min(100, (original.getPriorityScore() == null ? 50 : original.getPriorityScore()) + 5);
        original.setPriorityScore(boostedScore);
        original.setPriority(determinePriority(boostedScore));

        waterIssueRepository.save(original);
        WaterIssue saved = waterIssueRepository.save(issue);

        if (actorEmail != null) {
            User actor = userRepository.findByEmail(actorEmail).orElse(null);
            if (actor != null) {
                issueEventRepository.save(IssueEvent.builder()
                        .issue(saved)
                        .actor(actor)
                        .oldStatus(oldStatus)
                        .newStatus(IssueStatus.DUPLICATE)
                        .note("Linked as duplicate of canonical issue #" + original.getId())
                        .build());
                issueEventRepository.save(IssueEvent.builder()
                        .issue(original)
                        .actor(actor)
                        .oldStatus(original.getStatus())
                        .newStatus(original.getStatus())
                        .note("Issue #" + saved.getId() + " linked as a duplicate. Affected count boosted to "
                                + original.getAffectedCount() + " (priority score " + boostedScore + ").")
                        .build());
            }
        }

        if (saved.getReporter() != null) {
            notificationService.notifyUser(
                    saved.getReporter(),
                    saved,
                    "Report #" + saved.getId() + " Linked",
                    "Your report was linked to existing canonical issue #" + original.getId()
                            + " so repairs are coordinated together.",
                    "DUPLICATE"
            );
        }

        return saved;
    }

    // 4. Flag a suspected fake report for manual coordinator review
    @Transactional
    public WaterIssue markFakeAndFreeze(Long issueId) {
        return markFakeForReview(issueId, true, null);
    }

    @Transactional
    public WaterIssue markFakeForReview(Long issueId, boolean flagged, String actorEmail) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Issue not found: " + issueId));

        // Flag for coordinator manual review only; never auto-freeze the reporter account.
        issue.setMarkedFake(flagged);
        WaterIssue saved = waterIssueRepository.save(issue);

        if (actorEmail != null) {
            User actor = userRepository.findByEmail(actorEmail).orElse(null);
            if (actor != null) {
                issueEventRepository.save(IssueEvent.builder()
                        .issue(saved)
                        .actor(actor)
                        .oldStatus(saved.getStatus())
                        .newStatus(saved.getStatus())
                        .note(flagged
                                ? "Flagged for manual authenticity review by coordinator."
                                : "Authenticity review flag cleared by coordinator.")
                        .build());
            }
        }

        return saved;
    }

    // 5. Get technician statistics
    @Transactional(readOnly = true)
    public Map<String, Object> getTechnicianStats(Long technicianId) {
        long totalAssigned = workOrderRepository.countByTechnicianId(technicianId);
        long totalResolved = workOrderRepository.countByTechnicianIdAndIssueStatus(
                technicianId, IssueStatus.RESOLVED);
        long pending = Math.max(0, totalAssigned - totalResolved);

        boolean isBusy = workOrderRepository.existsByTechnicianIdAndIssueStatusIn(
                technicianId,
                List.of(IssueStatus.ACCEPTED, IssueStatus.INSPECTING, IssueStatus.IN_PROGRESS)
        );
        boolean isAvailable = !isBusy;

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalAssigned", totalAssigned);
        stats.put("totalResolved", totalResolved);
        stats.put("pending", pending);
        stats.put("isAvailable", isAvailable);
        stats.put("status", isAvailable ? "AVAILABLE" : "BUSY");
        return stats;
    }

    // 6. Get all technicians for coordinator
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllTechniciansForCoordinator() {
        List<User> technicians = userRepository.findByRole(Role.TECHNICIAN);

        return technicians.stream().map(tech -> {
            Map<String, Object> stats = getTechnicianStats(tech.getId());
            boolean isAvailable = Boolean.TRUE.equals(stats.get("isAvailable"));

            Map<String, Object> technician = new HashMap<>();
            technician.put("id", tech.getId());
            technician.put("name", tech.getName());
            technician.put("email", tech.getEmail());
            technician.put("status", isAvailable ? "AVAILABLE" : "BUSY");
            technician.put("isAvailable", isAvailable);
            technician.put("totalAssigned", stats.get("totalAssigned"));
            technician.put("pending", stats.get("pending"));
            technician.put("totalResolved", stats.get("totalResolved"));
            technician.put("accountFrozen", Boolean.TRUE.equals(tech.getAccountFrozen()));
            return technician;
        }).toList();
    }

    // 7. Get GeoTrack map pins
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMapPins() {
        return waterIssueRepository.findAll().stream()
                .filter(issue -> issue.getLatitude() != null && issue.getLongitude() != null)
                .map(issue -> {
                    Map<String, Object> pin = new HashMap<>();
                    pin.put("id", issue.getId());
                    pin.put("category", issue.getCategory() != null ? issue.getCategory().name() : null);
                    pin.put("latitude", issue.getLatitude());
                    pin.put("longitude", issue.getLongitude());
                    pin.put("priority", issue.getPriority() != null ? issue.getPriority().name() : "MEDIUM");
                    pin.put("priorityScore", issue.getPriorityScore());
                    pin.put("status", issue.getStatus() != null ? issue.getStatus().name() : null);
                    pin.put("address", issue.getAddress());
                    pin.put("estimatedSeverity", issue.getEstimatedSeverity() != null ? issue.getEstimatedSeverity().name() : null);
                    pin.put("markedFake", Boolean.TRUE.equals(issue.getMarkedFake()));
                    pin.put("duplicateOfId", issue.getDuplicateOf() != null ? issue.getDuplicateOf().getId() : null);
                    pin.put("createdAt", issue.getCreatedAt());
                    return pin;
                })
                .toList();
    }

    // 8. Find nearby water leakage reports
    @Transactional(readOnly = true)
    public List<WaterIssue> findNearbyIssues(double lat, double lng, double radiusMeters) {
        if (radiusMeters <= 0) {
            throw new IllegalArgumentException("Radius must be greater than zero");
        }

        return waterIssueRepository.findAll().stream()
                .filter(issue -> issue.getLatitude() != null && issue.getLongitude() != null)
                .filter(issue -> calculateDistanceMeters(
                        lat, lng,
                        issue.getLatitude().doubleValue(),
                        issue.getLongitude().doubleValue()
                ) <= radiusMeters)
                .sorted(Comparator.comparingDouble(issue -> calculateDistanceMeters(
                        lat, lng,
                        issue.getLatitude().doubleValue(),
                        issue.getLongitude().doubleValue()
                )))
                .toList();
    }

    // 9. Calculate distance using Haversine formula
    public double calculateDistanceMeters(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371000.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2)
                * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    // 10. Rule-based smart water intelligence (estimates only, never measured savings)
    @Transactional(readOnly = true)
    public Map<String, Object> getWaterIntelligence(Long issueId) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Issue not found: " + issueId));

        int baseLitersPerHour = switch (
                issue.getEstimatedSeverity() != null ? issue.getEstimatedSeverity() : EstimatedSeverity.MINOR) {
            case MAJOR -> 500;
            case MODERATE -> 200;
            case MINOR -> 50;
        };

        double categoryMultiplier = 1.0;
        if (issue.getCategory() != null) {
            categoryMultiplier = switch (issue.getCategory()) {
                case BURST_PIPE -> 1.5;
                case OVERFLOW, OVERFLOWING_TANK -> 1.2;
                case DAMAGED_PIPE -> 1.1;
                default -> 1.0;
            };
        }

        int estimatedLitersPerHour = (int) Math.round(baseLitersPerHour * categoryMultiplier);
        int estimatedDailyLossLiters = estimatedLitersPerHour * 24;

        String recommendedSla = switch (
                issue.getPriority() != null ? issue.getPriority() : Priority.MEDIUM) {
            case CRITICAL -> "2 hours";
            case HIGH -> "6 hours";
            case MEDIUM -> "24 hours";
            case LOW -> "48 hours";
        };

        String actionAdvice = Boolean.TRUE.equals(issue.getNearCriticalFacility())
                ? "Dispatch nearest available technician immediately (near critical facility)."
                : "Assign to next available technician based on priority queue.";

        Map<String, Object> intelligence = new HashMap<>();
        intelligence.put("issueId", issue.getId());
        intelligence.put("priority", issue.getPriority() != null ? issue.getPriority().name() : "MEDIUM");
        intelligence.put("priorityScore", issue.getPriorityScore());
        intelligence.put("estimatedLitersPerHour", estimatedLitersPerHour);
        intelligence.put("estimatedDailyLossLiters", estimatedDailyLossLiters);
        intelligence.put("recommendedSla", recommendedSla);
        intelligence.put("actionAdvice", actionAdvice);
        intelligence.put("isEstimate", true);
        intelligence.put("disclaimer", "All water-loss figures are rule-based estimates, not measured flow readings.");
        return intelligence;
    }

    // 11. Rule-based fake report screening & verification (manual review only)
    @Transactional(readOnly = true)
    public Map<String, Object> checkIssueAuthenticity(Long issueId) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Issue not found: " + issueId));

        int suspicionScore = 0;
        List<String> reasons = new ArrayList<>();

        if (Boolean.TRUE.equals(issue.getMarkedFake())) {
            suspicionScore += 50;
            reasons.add("Manually flagged by a coordinator for authenticity review.");
        }

        if (!Boolean.TRUE.equals(issue.getDeclarationAccepted())) {
            suspicionScore += 15;
            reasons.add("Reporter did not accept the authenticity declaration.");
        }

        if (issueMediaRepository.findByIssueId(issue.getId()).isEmpty()) {
            suspicionScore += 10;
            reasons.add("No supporting photograph attached to this report.");
        }

        // Check repeated reports from the same reporter within 10 minutes.
        // Nearby reports from different users are NOT treated as fake-report evidence.
        if (issue.getReporter() != null && issue.getCreatedAt() != null) {
            LocalDateTime windowStart = issue.getCreatedAt().minusMinutes(10);
            long recentBySameUser = waterIssueRepository.findAll().stream()
                    .filter(other -> other.getReporter() != null
                            && other.getReporter().getId().equals(issue.getReporter().getId()))
                    .filter(other -> other.getCreatedAt() != null
                            && !other.getCreatedAt().isBefore(windowStart)
                            && !other.getCreatedAt().isAfter(issue.getCreatedAt()))
                    .count();

            if (recentBySameUser >= 3) {
                suspicionScore += 25;
                reasons.add("Reporter submitted " + recentBySameUser
                        + " reports within 10 minutes, including this report.");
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
        result.put("method", "RULE_BASED_SCREENING");
        result.put("disclaimer", "Rule-based screening highlights signals for human review; it does not prove a report is fake.");
        return result;
    }

    // 12. Full issue detail DTO (authorized)
    @Transactional(readOnly = true)
    public IssueDetailResponse getIssueDetail(Long issueId, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Issue not found: " + issueId));

        boolean isOwner = issue.getReporter() != null && issue.getReporter().getId().equals(user.getId());
        boolean isCoordinatorOrAdmin = user.getRole() == Role.COORDINATOR || user.getRole() == Role.ADMIN;
        boolean isAssignedTech = false;
        if (user.getRole() == Role.TECHNICIAN) {
            isAssignedTech = workOrderRepository.findByIssueId(issueId)
                    .map(wo -> wo.getTechnician().getId().equals(user.getId()))
                    .orElse(false);
        }

        if (!isOwner && !isCoordinatorOrAdmin && !isAssignedTech) {
            throw new AccessDeniedException("You are not authorized to view this issue.");
        }

        return buildIssueDetail(issue);
    }

    @Transactional(readOnly = true)
    public IssueDetailResponse buildIssueDetail(WaterIssue issue) {
        List<IssueMedia> mediaEntities = issueMediaRepository.findByIssueId(issue.getId());
        List<Map<String, Object>> mediaList = mediaEntities.stream().map(m -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", m.getId());
            map.put("fileUrl", m.getFileUrl());
            map.put("mediaType", m.getMediaType());
            map.put("uploadedAt", m.getUploadedAt());
            return map;
        }).toList();

        String photoUrl = mediaEntities.stream()
                .filter(m -> "BEFORE_PHOTO".equalsIgnoreCase(m.getMediaType()))
                .map(IssueMedia::getFileUrl)
                .findFirst()
                .orElse(mediaEntities.isEmpty() ? null : mediaEntities.get(0).getFileUrl());

        List<Map<String, Object>> eventList = issueEventRepository
                .findByIssueIdOrderByCreatedAtAsc(issue.getId())
                .stream()
                .map(ev -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", ev.getId());
                    map.put("actorName", ev.getActor() != null ? ev.getActor().getName() : "System");
                    map.put("actorRole", ev.getActor() != null && ev.getActor().getRole() != null ? ev.getActor().getRole().name() : null);
                    map.put("oldStatus", ev.getOldStatus() != null ? ev.getOldStatus().name() : null);
                    map.put("newStatus", ev.getNewStatus() != null ? ev.getNewStatus().name() : null);
                    map.put("note", ev.getNote());
                    map.put("createdAt", ev.getCreatedAt());
                    return map;
                })
                .toList();

        WorkOrder wo = workOrderRepository.findByIssueId(issue.getId()).orElse(null);
        Map<String, Object> woMap = null;
        Map<String, Object> resMap = null;
        if (wo != null) {
            woMap = new HashMap<>();
            woMap.put("id", wo.getId());
            woMap.put("technicianId", wo.getTechnician() != null ? wo.getTechnician().getId() : null);
            woMap.put("technicianName", wo.getTechnician() != null ? wo.getTechnician().getName() : null);
            woMap.put("technicianEmail", wo.getTechnician() != null ? wo.getTechnician().getEmail() : null);
            woMap.put("assignedByName", wo.getAssignedBy() != null ? wo.getAssignedBy().getName() : null);
            woMap.put("status", wo.getStatus() != null ? wo.getStatus().name() : null);
            woMap.put("dueAt", wo.getDueAt());
            woMap.put("createdAt", wo.getCreatedAt());
            woMap.put("updatedAt", wo.getUpdatedAt());

            Resolution res = resolutionRepository.findByWorkOrderId(wo.getId()).orElse(null);
            if (res != null) {
                resMap = new HashMap<>();
                resMap.put("id", res.getId());
                resMap.put("repairNotes", res.getRepairNotes());
                resMap.put("evidenceUrl", res.getEvidenceUrl());
                resMap.put("resolvedAt", res.getResolvedAt());
            }
        }

        List<Feedback> fbEntities = feedbackRepository.findByIssueId(issue.getId());
        List<Map<String, Object>> fbList = fbEntities.stream().map(f -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", f.getId());
            map.put("reporterName", f.getReporter() != null ? f.getReporter().getName() : null);
            map.put("rating", f.getRating());
            map.put("comment", f.getComment());
            map.put("createdAt", f.getCreatedAt());
            return map;
        }).toList();

        int duplicateCount = waterIssueRepository.findByDuplicateOfId(issue.getId()).size();

        return IssueDetailResponse.builder()
                .id(issue.getId())
                .reporterId(issue.getReporter() != null ? issue.getReporter().getId() : null)
                .reporterName(issue.getReporter() != null ? issue.getReporter().getName() : null)
                .reporterEmail(issue.getReporter() != null ? issue.getReporter().getEmail() : null)
                .category(issue.getCategory())
                .description(issue.getDescription())
                .latitude(issue.getLatitude())
                .longitude(issue.getLongitude())
                .address(issue.getAddress())
                .affectedFacility(issue.getAffectedFacility())
                .priority(issue.getPriority())
                .priorityScore(issue.getPriorityScore())
                .status(issue.getStatus())
                .estimatedSeverity(issue.getEstimatedSeverity())
                .affectedZone(issue.getAffectedZone())
                .nearCriticalFacility(issue.getNearCriticalFacility())
                .criticalFacilityType(issue.getCriticalFacilityType())
                .declarationAccepted(issue.getDeclarationAccepted())
                .markedFake(issue.getMarkedFake())
                .duplicateOfId(issue.getDuplicateOf() != null ? issue.getDuplicateOf().getId() : null)
                .duplicateCount(duplicateCount)
                .affectedCount(issue.getAffectedCount())
                .reopenCount(issue.getReopenCount())
                .observedAt(issue.getObservedAt())
                .photoCapturedAt(issue.getPhotoCapturedAt())
                .createdAt(issue.getCreatedAt())
                .updatedAt(issue.getUpdatedAt())
                .photoUrl(photoUrl)
                .media(mediaList)
                .events(eventList)
                .workOrder(woMap)
                .resolution(resMap)
                .feedback(fbList)
                .hasFeedback(!fbList.isEmpty())
                .build();
    }

    // 13. Search, filter, sort, paginate issues for coordinators/admins
    @Transactional(readOnly = true)
    public PageResponse<IssueDetailResponse> searchIssues(
            String q,
            IssueCategory category,
            IssueStatus status,
            Priority priority,
            Boolean markedFake,
            String sortBy,
            String sortDir,
            int page,
            int size) {

        String sortField = switch (sortBy != null ? sortBy : "createdAt") {
            case "priorityScore", "priority" -> "priorityScore";
            case "updatedAt" -> "updatedAt";
            case "status" -> "status";
            default -> "createdAt";
        };
        Sort.Direction dir = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)), Sort.by(dir, sortField));

        Page<WaterIssue> result = waterIssueRepository.searchIssues(
                (q != null && !q.isBlank()) ? q.trim() : null,
                category,
                status,
                priority,
                markedFake,
                pageable
        );

        List<IssueDetailResponse> content = result.getContent().stream()
                .map(this::buildIssueDetail)
                .toList();

        return PageResponse.<IssueDetailResponse>builder()
                .content(content)
                .page(result.getNumber())
                .size(result.getSize())
                .totalElements(result.getTotalElements())
                .totalPages(result.getTotalPages())
                .first(result.isFirst())
                .last(result.isLast())
                .build();
    }

    // 14. Service performance analytics for Coordinator & Admin dashboard
    @Transactional(readOnly = true)
    public Map<String, Object> getServicePerformance() {
        List<WaterIssue> allIssues = waterIssueRepository.findAll();
        long totalReports = allIssues.size();

        long pendingReports = allIssues.stream()
                .filter(i -> i.getStatus() == IssueStatus.OPEN || i.getStatus() == IssueStatus.REOPENED)
                .count();
        long inProgressReports = allIssues.stream()
                .filter(i -> i.getStatus() == IssueStatus.ACCEPTED
                        || i.getStatus() == IssueStatus.INSPECTING
                        || i.getStatus() == IssueStatus.IN_PROGRESS)
                .count();
        long resolvedReports = allIssues.stream()
                .filter(i -> i.getStatus() == IssueStatus.RESOLVED)
                .count();
        long duplicateReports = allIssues.stream()
                .filter(i -> i.getStatus() == IssueStatus.DUPLICATE)
                .count();
        long flaggedReports = allIssues.stream()
                .filter(i -> Boolean.TRUE.equals(i.getMarkedFake()))
                .count();
        long criticalAndHighReports = allIssues.stream()
                .filter(i -> i.getPriority() == Priority.CRITICAL || i.getPriority() == Priority.HIGH)
                .count();

        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (IssueCategory cat : IssueCategory.values()) {
            byCategory.put(cat.name(), 0L);
        }
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (IssueStatus st : IssueStatus.values()) {
            byStatus.put(st.name(), 0L);
        }
        Map<String, Long> byPriority = new LinkedHashMap<>();
        for (Priority p : Priority.values()) {
            byPriority.put(p.name(), 0L);
        }

        Map<String, Long> locationCounts = new HashMap<>();
        long totalEstimatedDailyLoss = 0;

        for (WaterIssue issue : allIssues) {
            if (issue.getCategory() != null) {
                byCategory.merge(issue.getCategory().name(), 1L, Long::sum);
            }
            if (issue.getStatus() != null) {
                byStatus.merge(issue.getStatus().name(), 1L, Long::sum);
            }
            if (issue.getPriority() != null) {
                byPriority.merge(issue.getPriority().name(), 1L, Long::sum);
            }
            if (issue.getAddress() != null && !issue.getAddress().isBlank()) {
                String normalized = issue.getAddress().trim();
                locationCounts.merge(normalized, 1L, Long::sum);
            }
            if (issue.getStatus() != IssueStatus.RESOLVED && issue.getStatus() != IssueStatus.DUPLICATE) {
                int base = switch (issue.getEstimatedSeverity() != null ? issue.getEstimatedSeverity() : EstimatedSeverity.MINOR) {
                    case MAJOR -> 500;
                    case MODERATE -> 200;
                    case MINOR -> 50;
                };
                double mult = (issue.getCategory() == IssueCategory.BURST_PIPE) ? 1.5
                        : (issue.getCategory() == IssueCategory.OVERFLOW || issue.getCategory() == IssueCategory.OVERFLOWING_TANK) ? 1.2 : 1.0;
                totalEstimatedDailyLoss += Math.round(base * mult) * 24L;
            }
        }

        List<Map<String, Object>> recurringLocations = locationCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(6)
                .map(e -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("address", e.getKey());
                    m.put("count", e.getValue());
                    return m;
                })
                .toList();

        // Technicians summary
        List<Map<String, Object>> technicians = getAllTechniciansForCoordinator();
        long availableTechnicians = technicians.stream().filter(t -> Boolean.TRUE.equals(t.get("isAvailable"))).count();
        long busyTechnicians = technicians.size() - availableTechnicians;

        // Active work orders
        long activeWorkOrders = workOrderRepository.countByStatusIn(
                List.of(IssueStatus.ACCEPTED, IssueStatus.INSPECTING, IssueStatus.IN_PROGRESS));

        // Average response & resolution hours (real computed values from timestamps)
        List<WorkOrder> allWorkOrders = workOrderRepository.findAll();
        double avgAssignHours = allWorkOrders.stream()
                .filter(wo -> wo.getCreatedAt() != null && wo.getIssue() != null && wo.getIssue().getCreatedAt() != null)
                .mapToDouble(wo -> Math.max(0, Duration.between(wo.getIssue().getCreatedAt(), wo.getCreatedAt()).toMinutes() / 60.0))
                .average()
                .orElse(0.0);

        List<Resolution> allResolutions = resolutionRepository.findAll();
        double avgResolutionHours = allResolutions.stream()
                .filter(r -> r.getResolvedAt() != null && r.getWorkOrder() != null
                        && r.getWorkOrder().getIssue() != null && r.getWorkOrder().getIssue().getCreatedAt() != null)
                .mapToDouble(r -> Math.max(0, Duration.between(r.getWorkOrder().getIssue().getCreatedAt(), r.getResolvedAt()).toMinutes() / 60.0))
                .average()
                .orElse(0.0);

        long eligibleForClosure = Math.max(0, totalReports - duplicateReports);
        double closureRate = eligibleForClosure > 0
                ? Math.round((resolvedReports * 1000.0) / eligibleForClosure) / 10.0
                : 0.0;

        // Recent issues (latest 8)
        List<IssueDetailResponse> recentIssues = allIssues.stream()
                .sorted(Comparator.comparing(WaterIssue::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(8)
                .map(this::buildIssueDetail)
                .toList();

        // Average feedback rating
        double avgRating = feedbackRepository.findAll().stream()
                .mapToInt(Feedback::getRating)
                .average()
                .orElse(0.0);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("totalReports", totalReports);
        report.put("pendingReports", pendingReports);
        report.put("inProgressReports", inProgressReports);
        report.put("resolvedReports", resolvedReports);
        report.put("duplicateReports", duplicateReports);
        report.put("flaggedReports", flaggedReports);
        report.put("criticalAndHighReports", criticalAndHighReports);
        report.put("activeWorkOrders", activeWorkOrders);
        report.put("totalTechnicians", technicians.size());
        report.put("availableTechnicians", availableTechnicians);
        report.put("busyTechnicians", busyTechnicians);
        report.put("closureRatePercent", closureRate);
        report.put("averageAssignmentHours", Math.round(avgAssignHours * 10.0) / 10.0);
        report.put("averageResolutionHours", Math.round(avgResolutionHours * 10.0) / 10.0);
        report.put("averageFeedbackRating", Math.round(avgRating * 10.0) / 10.0);
        report.put("estimatedActiveDailyLossLiters", totalEstimatedDailyLoss);
        report.put("issuesByCategory", byCategory);
        report.put("issuesByStatus", byStatus);
        report.put("issuesByPriority", byPriority);
        report.put("recurringLocations", recurringLocations);
        report.put("recentIssues", recentIssues);
        report.put("disclaimer", "Water-loss figures are rule-based estimates for active open issues, not measured water saved.");
        return report;
    }
}
