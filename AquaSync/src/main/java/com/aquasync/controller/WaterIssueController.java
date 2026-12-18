
package com.aquasync.controller;

import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.WaterIssue;

import com.aquasync.repository.WaterIssueRepository;
import com.aquasync.service.WaterIssueService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/issues")
@RequiredArgsConstructor
public class WaterIssueController {

    private final WaterIssueRepository waterIssueRepository;
    private final WaterIssueService waterIssueService;

    // 1. Create a new water issue
    @PostMapping
    public ResponseEntity<WaterIssue> createIssue(
            @RequestBody WaterIssue issue) {

        int score = waterIssueService.calculatePriorityScore(
                issue.getEstimatedSeverity(),
                issue.getAffectedZone(),
                issue.getNearCriticalFacility()
        );

        issue.setPriorityScore(score);
        issue.setPriority(waterIssueService.determinePriority(score));

        return ResponseEntity.ok(waterIssueRepository.save(issue));
    }

    // 2. Get reporter history
    @GetMapping("/reporter/{reporterId}")
    public ResponseEntity<List<WaterIssue>> getReporterHistory(
            @PathVariable Long reporterId) {

        return ResponseEntity.ok(
                waterIssueRepository.findByReporterIdOrderByCreatedAtDesc(reporterId)
        );
    }

    // 3. Get all issues by priority
    @GetMapping("/coordinator/all")
    public ResponseEntity<List<WaterIssue>> getAllIssuesByPriority() {

        return ResponseEntity.ok(
                waterIssueRepository.findAllByOrderByPriorityScoreDesc()
        );
    }

    // 4. Filter issues
    @GetMapping("/coordinator/filter")
    public ResponseEntity<List<WaterIssue>> filterIssues(
            @RequestParam String address,
            @RequestParam IssueCategory category,
            @RequestParam IssueStatus status) {

        return ResponseEntity.ok(
                waterIssueRepository
                        .findByAddressContainingIgnoreCaseAndCategoryAndStatusOrderByPriorityScoreDesc(
                                address, category, status
                        )
        );
    }

    // 5. Mark duplicate
    @PutMapping("/{issueId}/duplicate/{originalIssueId}")
    public ResponseEntity<WaterIssue> markDuplicate(
            @PathVariable Long issueId,
            @PathVariable Long originalIssueId) {

        return ResponseEntity.ok(
                waterIssueService.linkDuplicate(issueId, originalIssueId)
        );
    }

    // 6. Flag fake report
    @PutMapping("/{issueId}/mark-fake")
    public ResponseEntity<WaterIssue> markFake(
            @PathVariable Long issueId) {

        return ResponseEntity.ok(
                waterIssueService.markFakeAndFreeze(issueId)
        );
    }

    // 7. Technician statistics
    @GetMapping("/technicians/{technicianId}/stats")
    public ResponseEntity<Map<String, Object>> getTechnicianStats(
            @PathVariable Long technicianId) {

        return ResponseEntity.ok(
                waterIssueService.getTechnicianStats(technicianId)
        );
    }

    // 8. Get all technicians
    @GetMapping("/coordinator/technicians")
    public ResponseEntity<List<Map<String, Object>>> getAllTechnicians() {

        return ResponseEntity.ok(
                waterIssueService.getAllTechniciansForCoordinator()
        );
    }

    // 9. Get map pins
    @GetMapping("/map")
    public ResponseEntity<List<Map<String, Object>>> getMapPins() {

        return ResponseEntity.ok(
                waterIssueService.getMapPins()
        );
    }

    // 10. Find nearby issues
    @GetMapping("/nearby")
    public ResponseEntity<List<WaterIssue>> getNearbyIssues(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "100") double radiusMeters) {

        return ResponseEntity.ok(
                waterIssueService.findNearbyIssues(lat, lng, radiusMeters)
        );
    }

    // 11. Water issue intelligence
    @GetMapping("/{issueId}/intelligence")
    public ResponseEntity<Map<String, Object>> getWaterIntelligence(
            @PathVariable Long issueId) {

        return ResponseEntity.ok(
                waterIssueService.getWaterIntelligence(issueId)
        );
    }

    // 12. Fake report authenticity check
    @GetMapping("/{issueId}/authenticity")
    public ResponseEntity<Map<String, Object>> checkAuthenticity(
            @PathVariable Long issueId) {

        return ResponseEntity.ok(
                waterIssueService.checkIssueAuthenticity(issueId)
        );
    }
}
