package com.aquasync.controller;

import com.aquasync.dto.AssignTechnicianRequest;
import com.aquasync.dto.DuplicateRequest;
import com.aquasync.dto.PriorityCalculationRequest;
import com.aquasync.dto.TriageRequest;
import com.aquasync.dto.VerifyIssueRequest;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.WaterIssue;
import com.aquasync.service.CoordinatorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/coordinator")
@PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
@RequiredArgsConstructor
public class CoordinatorController {

    private final CoordinatorService coordinatorService;

    @GetMapping("/issues")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'TECHNICIAN', 'ADMIN')")
    public ResponseEntity<List<WaterIssue>> getAllIssues(
            @RequestParam(required = false) IssueStatus status) {
        return ResponseEntity.ok(coordinatorService.getAllIssues(status));
    }

    @GetMapping("/technicians")
    public ResponseEntity<List<Map<String, Object>>> getAllTechnicians() {
        return ResponseEntity.ok(coordinatorService.getAllTechnicians());
    }

    @GetMapping("/issues/{issueId}/potential-duplicates")
    public ResponseEntity<List<WaterIssue>> getPotentialDuplicates(
            @PathVariable Long issueId,
            @RequestParam(defaultValue = "200") double radiusMeters,
            @RequestParam(required = false) String location) {
        return ResponseEntity.ok(
                coordinatorService.findPotentialDuplicates(issueId, radiusMeters, location)
        );
    }

    @PatchMapping("/issues/{issueId}/triage")
    public ResponseEntity<WaterIssue> triageIssue(
            @PathVariable Long issueId,
            @RequestBody TriageRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                coordinatorService.triageIssue(issueId, request, authentication.getName())
        );
    }

    @PostMapping("/issues/{issueId}/priority")
    public ResponseEntity<WaterIssue> calculatePriority(
            @PathVariable Long issueId,
            @RequestBody PriorityCalculationRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                coordinatorService.calculateAndUpdatePriority(issueId, request, authentication.getName())
        );
    }

    @PostMapping("/issues/{issueId}/assign")
    public ResponseEntity<Map<String, Object>> assignTechnician(
            @PathVariable Long issueId,
            @RequestBody AssignTechnicianRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                coordinatorService.assignTechnician(issueId, request, authentication.getName())
        );
    }

    @PostMapping("/issues/{issueId}/verify")
    public ResponseEntity<WaterIssue> verifyIssue(
            @PathVariable Long issueId,
            @RequestBody VerifyIssueRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                coordinatorService.verifyIssue(issueId, request, authentication.getName())
        );
    }

    @PostMapping("/issues/{issueId}/duplicate")
    public ResponseEntity<WaterIssue> markAsDuplicate(
            @PathVariable Long issueId,
            @RequestBody DuplicateRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                coordinatorService.markAsDuplicate(issueId, request, authentication.getName())
        );
    }
}
