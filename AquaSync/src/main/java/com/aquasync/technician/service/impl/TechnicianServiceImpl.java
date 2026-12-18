package com.aquasync.technician.service.impl;

import com.aquasync.entity.*;
import com.aquasync.repository.*;
import com.aquasync.technician.dto.ResolutionRequest;
import com.aquasync.technician.dto.TechnicianWorkOrderResponse;
import com.aquasync.technician.dto.WorkOrderStatusUpdateRequest;
import com.aquasync.technician.service.TechnicianService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class TechnicianServiceImpl implements TechnicianService {

    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;
    private final WaterIssueRepository waterIssueRepository;
    private final ResolutionRepository resolutionRepository;
    private final IssueEventRepository issueEventRepository;

    public TechnicianServiceImpl(
            UserRepository userRepository,
            WorkOrderRepository workOrderRepository,
            WaterIssueRepository waterIssueRepository,
            ResolutionRepository resolutionRepository,
            IssueEventRepository issueEventRepository) {
        this.userRepository = userRepository;
        this.workOrderRepository = workOrderRepository;
        this.waterIssueRepository = waterIssueRepository;
        this.resolutionRepository = resolutionRepository;
        this.issueEventRepository = issueEventRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TechnicianWorkOrderResponse> getAssignedWorkOrders(String technicianEmail) {
        User technician = getTechnicianByEmail(technicianEmail);
        return workOrderRepository.findByTechnicianId(technician.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public TechnicianWorkOrderResponse getWorkOrderById(Long workOrderId, String technicianEmail) {
        User technician = getTechnicianByEmail(technicianEmail);
        WorkOrder workOrder = getOwnedWorkOrder(workOrderId, technician.getId());
        return mapToResponse(workOrder);
    }

    @Override
    public TechnicianWorkOrderResponse updateWorkOrderStatus(
            Long workOrderId, WorkOrderStatusUpdateRequest request, String technicianEmail) {
        User technician = getTechnicianByEmail(technicianEmail);
        WorkOrder workOrder = getOwnedWorkOrder(workOrderId, technician.getId());
        WaterIssue issue = workOrder.getIssue();

        IssueStatus oldStatus = issue.getStatus();
        IssueStatus newStatus = request.getStatus();

        workOrder.setStatus(newStatus);
        issue.setStatus(newStatus);

        workOrderRepository.save(workOrder);
        waterIssueRepository.save(issue);

        // Save audit event
        IssueEvent event = IssueEvent.builder()
                .issue(issue)
                .actor(technician)
                .oldStatus(oldStatus)
                .newStatus(newStatus)
                .note(request.getNote() != null ? request.getNote() : "Status updated by technician")
                .build();
        issueEventRepository.save(event);

        return mapToResponse(workOrder);
    }

    @Override
    public TechnicianWorkOrderResponse submitResolution(
            Long workOrderId, ResolutionRequest request, String technicianEmail) {
        User technician = getTechnicianByEmail(technicianEmail);
        WorkOrder workOrder = getOwnedWorkOrder(workOrderId, technician.getId());
        WaterIssue issue = workOrder.getIssue();

        IssueStatus oldStatus = issue.getStatus();

        // Save Resolution record
        Resolution resolution = Resolution.builder()
                .workOrder(workOrder)
                .repairNotes(request.getRepairNotes())
                .evidenceUrl(request.getEvidenceUrl())
                .build();
        resolutionRepository.save(resolution);

        // Mark WorkOrder and Issue as RESOLVED
        workOrder.setStatus(IssueStatus.RESOLVED);
        issue.setStatus(IssueStatus.RESOLVED);

        workOrderRepository.save(workOrder);
        waterIssueRepository.save(issue);

        // Save audit event
        IssueEvent event = IssueEvent.builder()
                .issue(issue)
                .actor(technician)
                .oldStatus(oldStatus)
                .newStatus(IssueStatus.RESOLVED)
                .note("Resolved: " + request.getRepairNotes())
                .build();
        issueEventRepository.save(event);

        return mapToResponse(workOrder);
    }

    private User getTechnicianByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Technician not found with email: " + email));
    }

    private WorkOrder getOwnedWorkOrder(Long workOrderId, Long technicianId) {
        WorkOrder workOrder = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new RuntimeException("WorkOrder not found with id: " + workOrderId));
        if (!workOrder.getTechnician().getId().equals(technicianId)) {
            throw new RuntimeException("Access denied: This work order is not assigned to you.");
        }
        return workOrder;
    }

    private TechnicianWorkOrderResponse mapToResponse(WorkOrder wo) {
        WaterIssue issue = wo.getIssue();
        String mapsUrl = "https://www.google.com/maps/dir/?api=1&destination="
                + issue.getLatitude() + "," + issue.getLongitude();

        return TechnicianWorkOrderResponse.builder()
                .workOrderId(wo.getId())
                .issueId(issue.getId())
                .category(issue.getCategory())
                .description(issue.getDescription())
                .latitude(issue.getLatitude())
                .longitude(issue.getLongitude())
                .address(issue.getAddress())
                .googleMapsUrl(mapsUrl)
                .priority(issue.getPriority())
                .priorityScore(issue.getPriorityScore())
                .status(wo.getStatus())
                .affectedFacility(issue.getAffectedFacility())
                .dueAt(wo.getDueAt())
                .createdAt(wo.getCreatedAt())
                .build();
    }
}