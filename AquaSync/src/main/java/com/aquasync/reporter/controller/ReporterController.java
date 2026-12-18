package com.aquasync.reporter.controller;

import com.aquasync.reporter.dto.CreateIssueRequest;
import com.aquasync.reporter.dto.FeedbackRequest;
import com.aquasync.reporter.dto.IssueResponse;
import com.aquasync.reporter.service.ReporterService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/reporter/issues")
@RequiredArgsConstructor
public class ReporterController {

    private final ReporterService reporterService;

    @PostMapping
    public ResponseEntity<IssueResponse> createIssue(
            @Valid @RequestBody CreateIssueRequest request,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reporterService.createIssue(request, authentication.getName()));
    }

    @PostMapping("/{id}/upload-photo")
    public ResponseEntity<IssueResponse> uploadPhoto(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {
        return ResponseEntity.ok(
                reporterService.uploadIssuePhoto(id, file, authentication.getName()));
    }

    @GetMapping({"", "/my"})
    public ResponseEntity<List<IssueResponse>> getMyIssues(Authentication authentication) {
        return ResponseEntity.ok(reporterService.getMyIssues(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<IssueResponse> getIssueById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(reporterService.getIssueById(id, authentication.getName()));
    }

    @PostMapping("/{id}/feedback")
    public ResponseEntity<String> submitFeedback(
            @PathVariable Long id,
            @Valid @RequestBody FeedbackRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(reporterService.submitFeedback(id, request, authentication.getName()));
    }
}