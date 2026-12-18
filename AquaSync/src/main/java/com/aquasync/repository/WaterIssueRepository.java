package com.aquasync.repository;

import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.WaterIssue;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WaterIssueRepository extends JpaRepository<WaterIssue, Long> {
    List<WaterIssue> findByReporterId(Long reporterId);
    Page<WaterIssue> findByStatus(IssueStatus status, Pageable pageable);
    Page<WaterIssue> findByCategory(IssueCategory category, Pageable pageable);
    List<WaterIssue> findByStatusNotAndCategory(IssueStatus status, IssueCategory category);

    List<WaterIssue> findByReporterIdOrderByCreatedAtDesc(Long reporterId);
    List<WaterIssue> findAllByOrderByPriorityScoreDesc();
    List<WaterIssue> findByAddressContainingIgnoreCaseAndCategoryAndStatusOrderByPriorityScoreDesc(
            String address, IssueCategory category, IssueStatus status);
}