package com.aquasync.technician.service.impl;

import com.aquasync.entity.*;
import com.aquasync.repository.*;
import com.aquasync.service.NotificationService;
import com.aquasync.technician.dto.ResolutionRequest;
import com.aquasync.technician.dto.TechnicianWorkOrderResponse;
import com.aquasync.technician.dto.WorkOrderStatusUpdateRequest;
import com.aquasync.technician.service.TechnicianService;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class TechnicianServiceImpl implements TechnicianService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");

    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;
    private final WaterIssueRepository waterIssueRepository;
    private final ResolutionRepository resolutionRepository;
    private final IssueEventRepository issueEventRepository;
    private final IssueMediaRepository issueMediaRepository;
    private final NotificationService notificationService;

    public TechnicianServiceImpl(
            UserRepository userRepository,
            WorkOrderRepository workOrderRepository,
            WaterIssueRepository waterIssueRepository,
            ResolutionRepository resolutionRepository,
            IssueEventRepository issueEventRepository,
            IssueMediaRepository issueMediaRepository,
            NotificationService notificationService) {
        this.userRepository = userRepository;
        this.workOrderRepository = workOrderRepository;
        this.waterIssueRepository = waterIssueRepository;
        this.resolutionRepository = resolutionRepository;
        this.issueEventRepository = issueEventRepository;
        this.issueMediaRepository = issueMediaRepository;
        this.notificationService = notificationService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TechnicianWorkOrderResponse> getAssignedWorkOrders(String technicianEmail) {
        User technician = getTechnicianByEmail(technicianEmail);
        return workOrderRepository.findByTechnicianIdOrderByIdDesc(technician.getId())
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
        if (request == null || request.getStatus() == null) {
            throw new IllegalArgumentException("New status is required.");
        }

        User technician = getTechnicianByEmail(technicianEmail);
        WorkOrder workOrder = getOwnedWorkOrder(workOrderId, technician.getId());
        WaterIssue issue = workOrder.getIssue();

        IssueStatus oldStatus = workOrder.getStatus();
        IssueStatus newStatus = request.getStatus();

        if (newStatus == IssueStatus.RESOLVED) {
            throw new IllegalArgumentException(
                    "Issues cannot be marked RESOLVED directly. Submit repair notes and completion evidence via the resolution form.");
        }

        validateTransition(oldStatus, newStatus);

        workOrder.setStatus(newStatus);
        issue.setStatus(newStatus);

        workOrderRepository.save(workOrder);
        waterIssueRepository.save(issue);
        syncDuplicatesStatus(issue);

        String note = (request.getNote() != null && !request.getNote().isBlank())
                ? request.getNote().trim()
                : "Status updated from " + oldStatus + " to " + newStatus + " by technician.";

        issueEventRepository.save(IssueEvent.builder()
                .issue(issue)
                .actor(technician)
                .oldStatus(oldStatus)
                .newStatus(newStatus)
                .note(note)
                .build());

        if (issue.getReporter() != null) {
            notificationService.notifyUser(
                    issue.getReporter(),
                    issue,
                    "Report #" + issue.getId() + " Status: " + newStatus.name().replace('_', ' '),
                    technician.getName() + " updated your issue status to " + newStatus.name().replace('_', ' ') + ".",
                    "STATUS_UPDATED"
            );
        }

        return mapToResponse(workOrder);
    }

    @Override
    public Map<String, Object> uploadEvidencePhoto(Long workOrderId, MultipartFile file, String technicianEmail) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select an image file to upload.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
            throw new IllegalArgumentException("Only image files (JPG, PNG, WEBP, GIF) are allowed.");
        }

        User technician = getTechnicianByEmail(technicianEmail);
        WorkOrder workOrder = getOwnedWorkOrder(workOrderId, technician.getId());
        WaterIssue issue = workOrder.getIssue();

        try {
            Path uploadDir = Paths.get("uploads");
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }

            String originalFilename = file.getOriginalFilename();
            String safeName = (originalFilename != null)
                    ? originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_")
                    : "evidence.jpg";
            int dotIdx = safeName.lastIndexOf('.');
            String ext = dotIdx >= 0 ? safeName.substring(dotIdx + 1).toLowerCase() : "jpg";
            if (!ALLOWED_EXTENSIONS.contains(ext)) {
                safeName = safeName + ".jpg";
            }
            String fileName = "evidence_" + UUID.randomUUID() + "_" + safeName;

            Path filePath = uploadDir.resolve(fileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            String evidenceUrl = "/uploads/" + fileName;

            issueMediaRepository.save(IssueMedia.builder()
                    .issue(issue)
                    .fileUrl(evidenceUrl)
                    .mediaType("AFTER_PHOTO")
                    .build());

            return Map.of("evidenceUrl", evidenceUrl, "message", "Completion evidence uploaded.");
        } catch (IOException e) {
            throw new RuntimeException("Failed to store evidence photo: " + e.getMessage());
        }
    }

    @Override
    public TechnicianWorkOrderResponse submitResolution(
            Long workOrderId, ResolutionRequest request, String technicianEmail) {
        User technician = getTechnicianByEmail(technicianEmail);
        WorkOrder workOrder = getOwnedWorkOrder(workOrderId, technician.getId());
        WaterIssue issue = workOrder.getIssue();

        if (workOrder.getStatus() == IssueStatus.RESOLVED
                || resolutionRepository.findByWorkOrderId(workOrder.getId()).isPresent()) {
            throw new IllegalStateException("This work order has already been resolved.");
        }

        if (workOrder.getStatus() != IssueStatus.IN_PROGRESS && workOrder.getStatus() != IssueStatus.INSPECTING) {
            throw new IllegalStateException(
                    "Start inspection and repair work (INSPECTING or IN_PROGRESS) before submitting a resolution.");
        }

        if (request == null || request.getRepairNotes() == null || request.getRepairNotes().trim().length() < 5) {
            throw new IllegalArgumentException("Detailed repair notes (at least 5 characters) are required.");
        }
        if (request.getEvidenceUrl() == null || request.getEvidenceUrl().isBlank()) {
            throw new IllegalArgumentException("Completion evidence (after-repair photo URL or upload) is required.");
        }

        IssueStatus oldStatus = issue.getStatus();

        Resolution resolution = Resolution.builder()
                .workOrder(workOrder)
                .repairNotes(request.getRepairNotes().trim())
                .evidenceUrl(request.getEvidenceUrl().trim())
                .build();
        resolutionRepository.save(resolution);

        workOrder.setStatus(IssueStatus.RESOLVED);
        issue.setStatus(IssueStatus.RESOLVED);

        workOrderRepository.save(workOrder);
        waterIssueRepository.save(issue);
        syncDuplicatesStatus(issue);

        issueEventRepository.save(IssueEvent.builder()
                .issue(issue)
                .actor(technician)
                .oldStatus(oldStatus)
                .newStatus(IssueStatus.RESOLVED)
                .note("Resolved by " + technician.getName() + ": " + request.getRepairNotes().trim())
                .build());

        if (issue.getReporter() != null) {
            notificationService.notifyUser(
                    issue.getReporter(),
                    issue,
                    "Report #" + issue.getId() + " Resolved!",
                    "Technician " + technician.getName() + " resolved your water issue. View the evidence and share your feedback.",
                    "RESOLVED"
            );
        }
        notificationService.notifyRole(
                Role.COORDINATOR,
                issue,
                "Work Order #" + workOrder.getId() + " Completed",
                technician.getName() + " resolved Issue #" + issue.getId() + " at " + issue.getAddress() + ".",
                "RESOLVED"
        );

        return mapToResponse(workOrder);
    }

    private void validateTransition(IssueStatus from, IssueStatus to) {
        if (from == to) return;

        boolean valid = switch (from) {
            case ACCEPTED -> to == IssueStatus.INSPECTING;
            case INSPECTING -> to == IssueStatus.IN_PROGRESS;
            case IN_PROGRESS -> to == IssueStatus.INSPECTING; // allow step back only if re-inspecting
            case REOPENED -> to == IssueStatus.ACCEPTED || to == IssueStatus.INSPECTING;
            default -> false;
        };

        if (!valid) {
            throw new IllegalStateException(
                    "Invalid status transition: " + from + " -> " + to
                            + ". Required flow: ACCEPTED -> INSPECTING -> IN_PROGRESS -> RESOLVED.");
        }
    }

    private void syncDuplicatesStatus(WaterIssue originalIssue) {
        List<WaterIssue> linkedDuplicates = waterIssueRepository.findByDuplicateOfId(originalIssue.getId());
        for (WaterIssue dup : linkedDuplicates) {
            dup.setStatus(originalIssue.getStatus());
            dup.setPriority(originalIssue.getPriority());
            dup.setPriorityScore(originalIssue.getPriorityScore());
        }
        if (!linkedDuplicates.isEmpty()) {
            waterIssueRepository.saveAll(linkedDuplicates);
        }
    }

    private User getTechnicianByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Technician not found with email: " + email));
    }

    private WorkOrder getOwnedWorkOrder(Long workOrderId, Long technicianId) {
        WorkOrder workOrder = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new IllegalArgumentException("WorkOrder not found with id: " + workOrderId));
        if (!workOrder.getTechnician().getId().equals(technicianId)) {
            throw new AccessDeniedException("Access denied: This work order is not assigned to you.");
        }
        return workOrder;
    }

    private TechnicianWorkOrderResponse mapToResponse(WorkOrder wo) {
        WaterIssue issue = wo.getIssue();
        String mapsUrl = "https://www.google.com/maps/dir/?api=1&destination="
                + issue.getLatitude() + "," + issue.getLongitude();

        List<IssueMedia> mediaEntities = issueMediaRepository.findByIssueId(issue.getId());
        List<Map<String, Object>> mediaList = mediaEntities.stream().map(m -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", m.getId());
            map.put("fileUrl", m.getFileUrl());
            map.put("mediaType", m.getMediaType());
            map.put("uploadedAt", m.getUploadedAt());
            return map;
        }).toList();

        String firstBeforePhoto = mediaEntities.stream()
                .filter(m -> "BEFORE_PHOTO".equalsIgnoreCase(m.getMediaType()))
                .map(IssueMedia::getFileUrl)
                .findFirst()
                .orElse(mediaEntities.isEmpty() ? null : mediaEntities.get(0).getFileUrl());

        Map<String, Object> resMap = null;
        Optional<Resolution> optRes = resolutionRepository.findByWorkOrderId(wo.getId());
        if (optRes.isPresent()) {
            Resolution res = optRes.get();
            resMap = new HashMap<>();
            resMap.put("id", res.getId());
            resMap.put("repairNotes", res.getRepairNotes());
            resMap.put("evidenceUrl", res.getEvidenceUrl());
            resMap.put("resolvedAt", res.getResolvedAt());
        }

        return TechnicianWorkOrderResponse.builder()
                .workOrderId(wo.getId())
                .issueId(issue.getId())
                .reporterName(issue.getReporter() != null ? issue.getReporter().getName() : null)
                .category(issue.getCategory())
                .description(issue.getDescription())
                .latitude(issue.getLatitude())
                .longitude(issue.getLongitude())
                .address(issue.getAddress())
                .googleMapsUrl(mapsUrl)
                .priority(issue.getPriority())
                .priorityScore(issue.getPriorityScore())
                .status(wo.getStatus())
                .estimatedSeverity(issue.getEstimatedSeverity())
                .affectedZone(issue.getAffectedZone())
                .nearCriticalFacility(issue.getNearCriticalFacility())
                .criticalFacilityType(issue.getCriticalFacilityType())
                .declarationAccepted(issue.getDeclarationAccepted())
                .markedFake(issue.getMarkedFake())
                .affectedFacility(issue.getAffectedFacility())
                .dueAt(wo.getDueAt())
                .createdAt(wo.getCreatedAt())
                .updatedAt(wo.getUpdatedAt())
                .photoUrl(firstBeforePhoto)
                .media(mediaList)
                .resolution(resMap)
                .build();
    }
}
