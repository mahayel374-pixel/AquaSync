package com.aquasync.reporter.service.impl;

import com.aquasync.entity.AffectedZone;
import com.aquasync.entity.EstimatedSeverity;
import com.aquasync.entity.Feedback;
import com.aquasync.entity.IssueEvent;
import com.aquasync.entity.IssueMedia;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import com.aquasync.entity.Role;
import com.aquasync.entity.User;
import com.aquasync.entity.WaterIssue;
import com.aquasync.entity.WorkOrder;
import com.aquasync.reporter.dto.CreateIssueRequest;
import com.aquasync.reporter.dto.FeedbackRequest;
import com.aquasync.reporter.dto.IssueResponse;
import com.aquasync.reporter.dto.PhotoMetaData;
import com.aquasync.reporter.service.ReporterService;
import com.aquasync.reporter.util.ExifUtils;
import com.aquasync.repository.FeedbackRepository;
import com.aquasync.repository.IssueEventRepository;
import com.aquasync.repository.IssueMediaRepository;
import com.aquasync.repository.UserRepository;
import com.aquasync.repository.WaterIssueRepository;
import com.aquasync.repository.WorkOrderRepository;
import com.aquasync.service.NotificationService;
import com.aquasync.service.WaterIssueService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReporterServiceImpl implements ReporterService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");

    private final WaterIssueRepository waterIssueRepository;
    private final UserRepository userRepository;
    private final IssueEventRepository issueEventRepository;
    private final IssueMediaRepository issueMediaRepository;
    private final FeedbackRepository feedbackRepository;
    private final WorkOrderRepository workOrderRepository;
    private final WaterIssueService waterIssueService;
    private final NotificationService notificationService;

    @Override
    @Transactional
    public IssueResponse createIssue(CreateIssueRequest request, String userEmail) {
        User reporter = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userEmail));

        if (Boolean.TRUE.equals(reporter.getAccountFrozen())) {
            throw new AccessDeniedException("Your account is currently frozen and cannot submit new reports.");
        }

        // Derive EstimatedSeverity from request.estimatedSeverity (preferred) or legacy priority hint
        EstimatedSeverity severity = request.getEstimatedSeverity();
        if (severity == null && request.getPriority() != null) {
            severity = switch (request.getPriority()) {
                case CRITICAL, HIGH -> EstimatedSeverity.MAJOR;
                case MEDIUM -> EstimatedSeverity.MODERATE;
                case LOW -> EstimatedSeverity.MINOR;
            };
        }
        if (severity == null) {
            severity = EstimatedSeverity.MODERATE;
        }

        AffectedZone zone = request.getAffectedZone() != null
                ? request.getAffectedZone()
                : AffectedZone.RESIDENTIAL_STREET;

        boolean nearCritical = Boolean.TRUE.equals(request.getNearCriticalFacility());

        // Compute priority server-side (never blindly trust client-supplied priority)
        int score = waterIssueService.calculatePriorityScore(severity, zone, nearCritical);
        Priority computedPriority = waterIssueService.determinePriority(score);

        int affectedCount = request.getAffectedCount() != null
                ? request.getAffectedCount()
                : zone.getBaselinePeople();

        WaterIssue issue = WaterIssue.builder()
                .reporter(reporter)
                .category(request.getCategory())
                .description(request.getDescription().trim())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .address(request.getAddress().trim())
                .affectedFacility(request.getAffectedFacility() != null ? request.getAffectedFacility() : zone.name())
                .estimatedSeverity(severity)
                .affectedZone(zone)
                .nearCriticalFacility(nearCritical)
                .criticalFacilityType(nearCritical ? request.getCriticalFacilityType() : null)
                .declarationAccepted(Boolean.TRUE.equals(request.getDeclarationAccepted()))
                .affectedCount(affectedCount)
                .priorityScore(score)
                .priority(computedPriority)
                .status(IssueStatus.OPEN)
                .markedFake(false)
                .observedAt(request.getObservedAt() != null ? request.getObservedAt() : LocalDateTime.now())
                .build();

        WaterIssue saved = waterIssueRepository.save(issue);

        if (request.getFileUrl() != null && !request.getFileUrl().isBlank()) {
            IssueMedia media = IssueMedia.builder()
                    .issue(saved)
                    .fileUrl(request.getFileUrl().trim())
                    .mediaType("BEFORE_PHOTO")
                    .build();
            issueMediaRepository.save(media);
        }

        IssueEvent event = IssueEvent.builder()
                .issue(saved)
                .actor(reporter)
                .oldStatus(null)
                .newStatus(IssueStatus.OPEN)
                .note("Issue reported by resident (" + reporter.getName() + "). Computed priority: "
                        + computedPriority + " (score " + score + ").")
                .build();
        issueEventRepository.save(event);

        notificationService.notifyRole(
                Role.COORDINATOR,
                saved,
                "New Water-Loss Report #" + saved.getId(),
                saved.getCategory() + " reported at " + saved.getAddress() + " [" + computedPriority + "].",
                "ISSUE_CREATED"
        );

        return mapToResponse(saved);
    }

    @Override
    @Transactional
    public IssueResponse uploadIssuePhoto(Long issueId, MultipartFile file, String userEmail) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select an image file to upload");
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
            throw new IllegalArgumentException("Only image files (JPG, PNG, WEBP, GIF) are allowed.");
        }

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Issue not found: " + issueId));

        if (!issue.getReporter().getEmail().equals(userEmail)) {
            throw new AccessDeniedException("You are not authorized to upload photos for this issue");
        }

        try {
            PhotoMetaData meta = ExifUtils.extractMetadata(file);
            boolean updated = false;

            if (meta.getObservedAt() != null) {
                issue.setPhotoCapturedAt(meta.getObservedAt());
                updated = true;
            }
            if (meta.getLatitude() != null && meta.getLongitude() != null) {
                // Keep reporter's selected coordinates if already set, otherwise fill from EXIF
                if (issue.getLatitude() == null || issue.getLongitude() == null) {
                    issue.setLatitude(meta.getLatitude());
                    issue.setLongitude(meta.getLongitude());
                    updated = true;
                }
            }
            if (updated) {
                issue = waterIssueRepository.save(issue);
            }

            Path uploadDir = Paths.get("uploads");
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }

            String originalFilename = file.getOriginalFilename();
            String safeName = (originalFilename != null)
                    ? originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_")
                    : "photo.jpg";
            int dotIdx = safeName.lastIndexOf('.');
            String ext = dotIdx >= 0 ? safeName.substring(dotIdx + 1).toLowerCase() : "jpg";
            if (!ALLOWED_EXTENSIONS.contains(ext)) {
                ext = "jpg";
                safeName = safeName + ".jpg";
            }
            String fileName = UUID.randomUUID() + "_" + safeName;

            Path filePath = uploadDir.resolve(fileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "/uploads/" + fileName;

            IssueMedia media = IssueMedia.builder()
                    .issue(issue)
                    .fileUrl(fileUrl)
                    .mediaType("BEFORE_PHOTO")
                    .build();
            issueMediaRepository.save(media);

            return mapToResponse(issue);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store uploaded file: " + e.getMessage());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<IssueResponse> getMyIssues(String userEmail) {
        User reporter = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userEmail));

        return waterIssueRepository.findByReporterIdOrderByCreatedAtDesc(reporter.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public IssueResponse getIssueById(Long issueId, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userEmail));

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Issue not found: " + issueId));

        boolean isOwner = issue.getReporter().getId().equals(user.getId());
        boolean isStaff = user.getRole() == Role.COORDINATOR
                || user.getRole() == Role.TECHNICIAN
                || user.getRole() == Role.ADMIN;

        if (!isOwner && !isStaff) {
            throw new AccessDeniedException("You are not authorized to view this issue");
        }

        return mapToResponse(issue);
    }

    @Override
    @Transactional
    public String submitFeedback(Long issueId, FeedbackRequest request, String userEmail) {
        User reporter = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userEmail));

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new IllegalArgumentException("Issue not found: " + issueId));

        if (!issue.getReporter().getId().equals(reporter.getId())) {
            throw new AccessDeniedException("You can only submit feedback for your own issues");
        }

        if (issue.getStatus() != IssueStatus.RESOLVED) {
            throw new IllegalStateException("Feedback can only be submitted after an issue is resolved.");
        }

        if (feedbackRepository.existsByIssueIdAndReporterId(issueId, reporter.getId())) {
            throw new IllegalStateException("You have already submitted feedback for this issue.");
        }

        Feedback feedback = Feedback.builder()
                .issue(issue)
                .reporter(reporter)
                .rating(request.getRating())
                .comment(request.getComment() != null ? request.getComment().trim() : null)
                .build();
        feedbackRepository.save(feedback);

        issueEventRepository.save(IssueEvent.builder()
                .issue(issue)
                .actor(reporter)
                .oldStatus(issue.getStatus())
                .newStatus(issue.getStatus())
                .note("Reporter submitted feedback: " + request.getRating() + "/5 stars"
                        + (request.getComment() != null && !request.getComment().isBlank()
                        ? " - \"" + request.getComment().trim() + "\"" : ""))
                .build());

        notificationService.notifyRole(
                Role.COORDINATOR,
                issue,
                "Feedback Received for Issue #" + issue.getId(),
                reporter.getName() + " rated resolution " + request.getRating() + "/5.",
                "FEEDBACK"
        );

        return "Feedback submitted successfully";
    }

    private IssueResponse mapToResponse(WaterIssue issue) {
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

        boolean hasFeedback = issue.getReporter() != null
                && feedbackRepository.existsByIssueIdAndReporterId(issue.getId(), issue.getReporter().getId());

        WorkOrder wo = workOrderRepository.findByIssueId(issue.getId()).orElse(null);

        return IssueResponse.builder()
                .id(issue.getId())
                .category(issue.getCategory())
                .description(issue.getDescription())
                .latitude(issue.getLatitude())
                .longitude(issue.getLongitude())
                .address(issue.getAddress())
                .affectedFacility(issue.getAffectedFacility())
                .priority(issue.getPriority())
                .priorityScore(issue.getPriorityScore())
                .status(issue.getStatus())
                .estimatedSeverity(issue.getEstimatedSeverity())
                .affectedZone(issue.getAffectedZone())
                .nearCriticalFacility(issue.getNearCriticalFacility())
                .criticalFacilityType(issue.getCriticalFacilityType())
                .declarationAccepted(issue.getDeclarationAccepted())
                .markedFake(issue.getMarkedFake())
                .duplicateOfId(issue.getDuplicateOf() != null ? issue.getDuplicateOf().getId() : null)
                .affectedCount(issue.getAffectedCount())
                .reopenCount(issue.getReopenCount())
                .observedAt(issue.getObservedAt())
                .photoCapturedAt(issue.getPhotoCapturedAt())
                .createdAt(issue.getCreatedAt())
                .updatedAt(issue.getUpdatedAt())
                .photoUrl(firstBeforePhoto)
                .media(mediaList)
                .hasFeedback(hasFeedback)
                .assignedTechnicianName(wo != null && wo.getTechnician() != null ? wo.getTechnician().getName() : null)
                .dueAt(wo != null ? wo.getDueAt() : null)
                .build();
    }
}
