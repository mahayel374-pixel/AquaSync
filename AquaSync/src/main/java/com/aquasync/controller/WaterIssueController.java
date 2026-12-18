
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

    @GetMapping("/reporter/{reporterId}")
    public ResponseEntity<List<WaterIssue>> getReporterHistory(
            @PathVariable Long reporterId) {

        return ResponseEntity.ok(
                waterIssueRepository.findByReporterIdOrderByCreatedAtDesc(reporterId)
        );
    }

    @GetMapping("/coordinator/all")
    public ResponseEntity<List<WaterIssue>> getAllIssuesByPriority() {

        return ResponseEntity.ok(
                waterIssueRepository.findAllByOrderByPriorityScoreDesc()
        );
    }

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

    @PutMapping("/{issueId}/duplicate/{originalIssueId}")
    public ResponseEntity<WaterIssue> markDuplicate(
            @PathVariable Long issueId,
            @PathVariable Long originalIssueId) {

        return ResponseEntity.ok(
                waterIssueService.linkDuplicate(issueId, originalIssueId)
        );
    }

    @PutMapping("/{issueId}/mark-fake")
    public ResponseEntity<WaterIssue> markFake(
            @PathVariable Long issueId) {

        return ResponseEntity.ok(
                waterIssueService.markFakeAndFreeze(issueId)
        );
    }

    @GetMapping("/technicians/{technicianId}/stats")
    public ResponseEntity<Map<String, Object>> getTechnicianStats(
            @PathVariable Long technicianId) {

        return ResponseEntity.ok(
                waterIssueService.getTechnicianStats(technicianId)
        );
    }

    @GetMapping("/coordinator/technicians")
    public ResponseEntity<List<Map<String, Object>>> getAllTechnicians() {

        return ResponseEntity.ok(
                waterIssueService.getAllTechniciansForCoordinator()
        );
    }
}
