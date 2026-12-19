package com.aquasync.reporter.dto;

import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class IssueResponse {
    private Long id;
    private IssueCategory category;
    private String description;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private String address;
    private String affectedFacility;
    private Priority priority;
    private Integer priorityScore;
    private IssueStatus status;
    private Integer affectedCount;
    private Integer reopenCount;
    private LocalDateTime observedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}