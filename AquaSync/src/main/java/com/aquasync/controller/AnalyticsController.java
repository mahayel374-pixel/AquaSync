package com.aquasync.controller;

import com.aquasync.service.WaterIssueService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class AnalyticsController {

    private final WaterIssueService waterIssueService;

    @GetMapping("/service-performance")
    @PreAuthorize("hasAnyRole('COORDINATOR', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> getServicePerformance() {
        return ResponseEntity.ok(waterIssueService.getServicePerformance());
    }
}
