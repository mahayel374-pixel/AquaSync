package com.aquasync.repository;

import com.aquasync.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    List<Feedback> findByIssueId(Long issueId);
    boolean existsByIssueIdAndReporterId(Long issueId, Long reporterId);
}