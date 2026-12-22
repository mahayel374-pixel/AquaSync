package com.aquasync.controller;

import com.aquasync.dto.IssueDetailResponse;
import com.aquasync.dto.PageResponse;
import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueEvent;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.entity.WaterIssue;
import com.aquasync.repository.IssueEventRepository;
import com.aquasync.repository.UserRepository;
import com.aquasync.repository.WaterIssueRepository;
import com.aquasync.service.NotificationService;
import com.aquasync.service.WaterIssueService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/issues")
@RequiredArgsConstructor
public class WaterIssueController {

    private final WaterIssueRepository waterIssueRepository;
    private final WaterIssueService waterIssueService;
    private final UserRepository userRepository;
    private final IssueEventRepository issueEventRepository;
    private final NotificationService notificationService;

    // 1. Create a new water issue (binds to authenticated reporter; computes priority server-side)
    @PostMapping
    @PreAuthorize("hasRole('REPORTER')")
    public ResponseEntity<WaterIssue> createIssue(
            @RequestBody WaterIssue issue,
            Authentication auth) {

        User reporter = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        issue.setId(null);
        issue.setReporter(reporter);
        issue.setStatus(IssueStatus.OPEN);
        issue.setMarkedFake(false);

        int score = waterIssueService.calculatePriorityScore(
                issue.getEstimatedSeverity(),
                issue.getAffectedZone(),
                issue.getNearCriticalFacility()
        );
        issue.setPriorityScore(score);
        issue.setPriority(waterIssueService.determinePriority(score));

        WaterIssue saved = waterIssueRepository.save(issue);
        issueEventRepository.save(IssueEvent.builder()
                .issue(saved)
                .actor(reporter)
                .oldStatus(null)
                .newStatus(IssueStatus.OPEN)
                .note("Issue reported by resident.")
                .build());
        notificationService.notifyRole(
                Role.COORDINATOR,
                saved,
                "New Water-Loss Report #" + saved.getId(),
                saved.getCategory() + " reported at " + saved.getAddress(),
                "ISSUE_CREATED"
        );
        return ResponseEntity.ok(saved);
    }

    // 2. Search/filter/paginate issues (Coordinator/Admin)
    @GetMapping
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
    public ResponseEntity<PageResponse<IssueDetailResponse>> searchIssues(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) IssueCategory category,
            @RequestParam(required = false) IssueStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) Boolean markedFake,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return ResponseEntity.ok(
                waterIssueService.searchIssues(q, category, status, priority, markedFake, sortBy, sortDir, page, size)
        );
    }

    // 3. Full issue details (owner, assigned technician, coordinator, admin)
    @GetMapping("/{issueId}")
    public ResponseEntity<IssueDetailResponse> getIssueDetail(
            @PathVariable Long issueId,
            Authentication auth) {
        return ResponseEntity.ok(waterIssueService.getIssueDetail(issueId, auth.getName()));
    }

    // 4. Issue timeline events
    @GetMapping("/{issueId}/events")
    public ResponseEntity<List<Map<String, Object>>> getIssueEvents(
            @PathVariable Long issueId,
            Authentication auth) {
        IssueDetailResponse detail = waterIssueService.getIssueDetail(issueId, auth.getName());
        return ResponseEntity.ok(detail.getEvents());
    }

    // 5. Get reporter history (own history or coordinator/admin)
    @GetMapping("/reporter/{reporterId}")
    public ResponseEntity<List<WaterIssue>> getReporterHistory(
            @PathVariable Long reporterId,
            Authentication auth) {
        User current = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        boolean allowed = current.getId().equals(reporterId)
                || current.getRole() == Role.COORDINATOR
                || current.getRole() == Role.ADMIN;
        if (!allowed) {
            throw new AccessDeniedException("You are not authorized to view another user's report history.");
        }
        return ResponseEntity.ok(
                waterIssueRepository.findByReporterIdOrderByCreatedAtDesc(reporterId)
        );
    }

    // 6. Get all issues by priority
    @GetMapping("/coordinator/all")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
    public ResponseEntity<List<WaterIssue>> getAllIssuesByPriority() {
        return ResponseEntity.ok(waterIssueRepository.findAllByOrderByPriorityScoreDesc());
    }

    // 7. Filter issues (optional params)
    @GetMapping("/coordinator/filter")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
    public ResponseEntity<PageResponse<IssueDetailResponse>> filterIssues(
            @RequestParam(required = false) String address,
            @RequestParam(required = false) IssueCategory category,
            @RequestParam(required = false) IssueStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(
                waterIssueService.searchIssues(address, category, status, priority, null, "priorityScore", "desc", page, size)
        );
    }

    // 8. Mark duplicate
    @PutMapping("/{issueId}/duplicate/{originalIssueId}")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
    public ResponseEntity<WaterIssue> markDuplicate(
            @PathVariable Long issueId,
            @PathVariable Long originalIssueId,
            Authentication auth) {
        return ResponseEntity.ok(waterIssueService.linkDuplicate(issueId, originalIssueId, auth.getName()));
    }

    // 9. Flag fake report for manual review
    @PutMapping("/{issueId}/mark-fake")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
    public ResponseEntity<WaterIssue> markFake(
            @PathVariable Long issueId,
            @RequestParam(defaultValue = "true") boolean flagged,
            Authentication auth) {
        return ResponseEntity.ok(waterIssueService.markFakeForReview(issueId, flagged, auth.getName()));
    }

    // 10. Technician statistics
    @GetMapping("/technicians/{technicianId}/stats")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN', 'TECHNICIAN')")
    public ResponseEntity<Map<String, Object>> getTechnicianStats(
            @PathVariable Long technicianId) {
        return ResponseEntity.ok(waterIssueService.getTechnicianStats(technicianId));
    }

    // 11. Get all technicians
    @GetMapping("/coordinator/technicians")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getAllTechnicians() {
        return ResponseEntity.ok(waterIssueService.getAllTechniciansForCoordinator());
    }

    // 12. Get map pins
    @GetMapping("/map")
    public ResponseEntity<List<Map<String, Object>>> getMapPins() {
        return ResponseEntity.ok(waterIssueService.getMapPins());
    }

    // 13. Find nearby issues
    @GetMapping("/nearby")
    public ResponseEntity<List<WaterIssue>> getNearbyIssues(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "100") double radiusMeters) {
        return ResponseEntity.ok(waterIssueService.findNearbyIssues(lat, lng, radiusMeters));
    }

    // 14. Water issue intelligence
    @GetMapping("/{issueId}/intelligence")
    public ResponseEntity<Map<String, Object>> getWaterIntelligence(
            @PathVariable Long issueId,
            Authentication auth) {
        // Authorization check
        waterIssueService.getIssueDetail(issueId, auth.getName());
        return ResponseEntity.ok(waterIssueService.getWaterIntelligence(issueId));
    }

    // 15. Fake report authenticity check
    @GetMapping("/{issueId}/authenticity")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> checkAuthenticity(@PathVariable Long issueId) {
        return ResponseEntity.ok(waterIssueService.checkIssueAuthenticity(issueId));
    }
}
