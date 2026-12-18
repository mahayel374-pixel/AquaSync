package com.aquasync.reporter.service;

import com.aquasync.reporter.dto.CreateIssueRequest;
import com.aquasync.reporter.dto.FeedbackRequest;
import com.aquasync.reporter.dto.IssueResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ReporterService {
    IssueResponse createIssue(CreateIssueRequest request, String userEmail);
    List<IssueResponse> getMyIssues(String userEmail);
    IssueResponse getIssueById(Long issueId, String userEmail);
    String submitFeedback(Long issueId, FeedbackRequest request, String userEmail);
    IssueResponse uploadIssuePhoto(Long issueId, MultipartFile file, String userEmail);
}