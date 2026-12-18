package com.aquasync.technician.controller;

import com.aquasync.technician.dto.ResolutionRequest;
import com.aquasync.technician.dto.TechnicianWorkOrderResponse;
import com.aquasync.technician.dto.WorkOrderStatusUpdateRequest;
import com.aquasync.technician.service.TechnicianService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/technician")
public class TechnicianController {

    private final TechnicianService technicianService;

    public TechnicianController(TechnicianService technicianService) {
        this.technicianService = technicianService;
    }

    @GetMapping("/work-orders")
    public ResponseEntity<List<TechnicianWorkOrderResponse>> getMyWorkOrders(Authentication auth) {
        return ResponseEntity.ok(technicianService.getAssignedWorkOrders(auth.getName()));
    }

    @GetMapping("/work-orders/{id}")
    public ResponseEntity<TechnicianWorkOrderResponse> getWorkOrder(
            @PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(technicianService.getWorkOrderById(id, auth.getName()));
    }

    @PatchMapping("/work-orders/{id}/status")
    public ResponseEntity<TechnicianWorkOrderResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody WorkOrderStatusUpdateRequest request,
            Authentication auth) {
        return ResponseEntity.ok(technicianService.updateWorkOrderStatus(id, request, auth.getName()));
    }

    @PostMapping("/work-orders/{id}/resolve")
    public ResponseEntity<TechnicianWorkOrderResponse> resolveWorkOrder(
            @PathVariable Long id,
            @RequestBody ResolutionRequest request,
            Authentication auth) {
        return ResponseEntity.ok(technicianService.submitResolution(id, request, auth.getName()));
    }
}
