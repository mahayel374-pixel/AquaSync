package com.aquasync.controller;

import com.aquasync.dto.AssignTechnicianRequest;
import com.aquasync.dto.DuplicateRequest;
import com.aquasync.dto.PriorityCalculationRequest;
import com.aquasync.dto.VerifyIssueRequest;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.User;
import com.aquasync.entity.WaterIssue;
import com.aquasync.entity.WorkOrder;
import com.aquasync.service.CoordinatorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/coordinator")
@PreAuthorize("hasRole('COORDINATOR')")
@RequiredArgsConstructor
public class CoordinatorController {

    private final CoordinatorService coordinatorService;

    @GetMapping("/issues")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'TECHNICIAN')")
    public ResponseEntity<List<WaterIssue>> getAllIssues(
            @RequestParam(required = false) IssueStatus status) {
        return ResponseEntity.ok(coordinatorService.getAllIssues(status));
    }

    @GetMapping("/technicians")
    public ResponseEntity<List<User>> getAllTechnicians() {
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

    @PostMapping("/issues/{issueId}/priority")
    public ResponseEntity<WaterIssue> calculatePriority(
            @PathVariable Long issueId,
            @RequestBody PriorityCalculationRequest request) {
        return ResponseEntity.ok(
                coordinatorService.calculateAndUpdatePriority(issueId, request)
        );
    }

    @PostMapping("/issues/{issueId}/assign")
    public ResponseEntity<WorkOrder> assignTechnician(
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
            @RequestBody VerifyIssueRequest request) {
        return ResponseEntity.ok(coordinatorService.verifyIssue(issueId, request));
    }

    @PostMapping("/issues/{issueId}/duplicate")
    public ResponseEntity<WaterIssue> markAsDuplicate(
            @PathVariable Long issueId,
            @RequestBody DuplicateRequest request) {
        return ResponseEntity.ok(coordinatorService.markAsDuplicate(issueId, request));
    }
}