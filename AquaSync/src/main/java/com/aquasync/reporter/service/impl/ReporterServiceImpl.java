package com.aquasync.reporter.service.impl;

import com.aquasync.entity.Feedback;
import com.aquasync.entity.IssueEvent;
import com.aquasync.entity.IssueMedia;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import com.aquasync.entity.User;
import com.aquasync.entity.WaterIssue;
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
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReporterServiceImpl implements ReporterService {

    private final WaterIssueRepository waterIssueRepository;
    private final UserRepository userRepository;
    private final IssueEventRepository issueEventRepository;
    private final IssueMediaRepository issueMediaRepository;
    private final FeedbackRepository feedbackRepository;

    @Override
    @Transactional
    public IssueResponse createIssue(CreateIssueRequest request, String userEmail) {
        User reporter = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        Priority finalPriority = request.getPriority() != null ? request.getPriority() : Priority.MEDIUM;

        WaterIssue issue = WaterIssue.builder()
                .reporter(reporter)
                .category(request.getCategory())
                .description(request.getDescription())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .address(request.getAddress())
                .affectedFacility(request.getAffectedFacility())
                .priority(finalPriority)
                .status(IssueStatus.OPEN)
                .observedAt(request.getObservedAt() != null ? request.getObservedAt() : LocalDateTime.now())
                .build();

        WaterIssue saved = waterIssueRepository.save(issue);

        if (request.getFileUrl() != null && !request.getFileUrl().isBlank()) {
            IssueMedia media = IssueMedia.builder()
                    .issue(saved)
                    .fileUrl(request.getFileUrl())
                    .mediaType("BEFORE_PHOTO")
                    .build();
            issueMediaRepository.save(media);
        }

        IssueEvent event = IssueEvent.builder()
                .issue(saved)
                .actor(reporter)
                .oldStatus(null)
                .newStatus(IssueStatus.OPEN)
                .note("Issue reported by resident")
                .build();
        issueEventRepository.save(event);

        return mapToResponse(saved);
    }

    @Override
    @Transactional
    public IssueResponse uploadIssuePhoto(Long issueId, MultipartFile file, String userEmail) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Please select an image file to upload");
        }

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Issue not found: " + issueId));

        if (!issue.getReporter().getEmail().equals(userEmail)) {
            throw new RuntimeException("You are not authorized to upload photos for this issue");
        }

        try {
            // 1. Extract GPS coordinates & timestamp from photo EXIF metadata
            PhotoMetaData meta = ExifUtils.extractMetadata(file);
            boolean updatedFromExif = false;

            if (meta.getLatitude() != null && meta.getLongitude() != null) {
                issue.setLatitude(meta.getLatitude());
                issue.setLongitude(meta.getLongitude());
                updatedFromExif = true;
            }
            if (meta.getObservedAt() != null) {
                issue.setObservedAt(meta.getObservedAt());
                updatedFromExif = true;
            }

            if (updatedFromExif) {
                issue = waterIssueRepository.save(issue);
            }

            // 2. Save image file to local uploads/ folder
            Path uploadDir = Paths.get("uploads");
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }

            String originalFilename = file.getOriginalFilename();
            String safeName = (originalFilename != null)
                    ? originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_")
                    : "photo.jpg";
            String fileName = UUID.randomUUID() + "_" + safeName;

            Path filePath = uploadDir.resolve(fileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            // 3. Convert to accessible URL and save in issue_media table
            String fileUrl = "http://localhost:8080/uploads/" + fileName;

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
    public List<IssueResponse> getMyIssues(String userEmail) {
        User reporter = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        return waterIssueRepository.findByReporterId(reporter.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public IssueResponse getIssueById(Long issueId, String userEmail) {
        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Issue not found: " + issueId));

        if (!issue.getReporter().getEmail().equals(userEmail)) {
            throw new RuntimeException("You are not authorized to view this issue");
        }

        return mapToResponse(issue);
    }

    @Override
    @Transactional
    public String submitFeedback(Long issueId, FeedbackRequest request, String userEmail) {
        User reporter = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        WaterIssue issue = waterIssueRepository.findById(issueId)
                .orElseThrow(() -> new RuntimeException("Issue not found: " + issueId));

        if (!issue.getReporter().getId().equals(reporter.getId())) {
            throw new RuntimeException("You can only submit feedback for your own issues");
        }

        Feedback feedback = Feedback.builder()
                .issue(issue)
                .reporter(reporter)
                .rating(request.getRating())
                .comment(request.getComment())
                .build();
        feedbackRepository.save(feedback);

        return "Feedback submitted successfully";
    }

    private IssueResponse mapToResponse(WaterIssue issue) {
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
                .affectedCount(issue.getAffectedCount())
                .reopenCount(issue.getReopenCount())
                .observedAt(issue.getObservedAt())
                .createdAt(issue.getCreatedAt())
                .updatedAt(issue.getUpdatedAt())
                .build();
    }
}