package com.aquasync.repository;

import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.WaterIssue;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface WaterIssueRepository extends JpaRepository<WaterIssue, Long> {
    List<WaterIssue> findByReporterId(Long reporterId);
    Page<WaterIssue> findByStatus(IssueStatus status, Pageable pageable);
    List<WaterIssue> findByStatus(IssueStatus status);
    Page<WaterIssue> findByCategory(IssueCategory category, Pageable pageable);
    List<WaterIssue> findByStatusNotAndCategory(IssueStatus status, IssueCategory category);

    // Fetch all duplicate issues connected to an original (canonical) issue
    List<WaterIssue> findByDuplicateOfId(Long canonicalIssueId);

    // Fetch candidate original issues matching category (and optional location keyword)
    @Query("""
        SELECT w FROM WaterIssue w
        WHERE w.id <> :issueId
          AND w.duplicateOf IS NULL
          AND w.category = :category
          AND (:location IS NULL OR :location = '' OR LOWER(w.address) LIKE LOWER(CONCAT('%', :location, '%')))
          AND w.status <> :excludedStatus
    """)
    List<WaterIssue> findCandidateDuplicates(
            @Param("issueId") Long issueId,
            @Param("category") IssueCategory category,
            @Param("location") String location,
            @Param("excludedStatus") IssueStatus excludedStatus
    );

    List<WaterIssue> findByReporterIdOrderByCreatedAtDesc(Long reporterId);
    List<WaterIssue> findAllByOrderByPriorityScoreDesc();
    List<WaterIssue> findByAddressContainingIgnoreCaseAndCategoryAndStatusOrderByPriorityScoreDesc(
            String address, IssueCategory category, IssueStatus status);

    @Query("""
        SELECT w FROM WaterIssue w
        WHERE (:q IS NULL OR :q = '' OR
               LOWER(w.address) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(w.description) LIKE LOWER(CONCAT('%', :q, '%')) OR
               CAST(w.id AS string) LIKE CONCAT('%', :q, '%'))
          AND (:category IS NULL OR w.category = :category)
          AND (:status IS NULL OR w.status = :status)
          AND (:priority IS NULL OR w.priority = :priority)
          AND (:markedFake IS NULL OR w.markedFake = :markedFake)
    """)
    Page<WaterIssue> searchIssues(
            @Param("q") String q,
            @Param("category") IssueCategory category,
            @Param("status") IssueStatus status,
            @Param("priority") com.aquasync.entity.Priority priority,
            @Param("markedFake") Boolean markedFake,
            Pageable pageable
    );
}