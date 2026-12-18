package com.aquasync.technician.dto;

import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class TechnicianWorkOrderResponse {
    private Long workOrderId;
    private Long issueId;
    private IssueCategory category;
    private String description;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private String address;
    private String googleMapsUrl;
    private Priority priority;
    private Integer priorityScore;
    private IssueStatus status;
    private String affectedFacility;
    private LocalDateTime dueAt;
    private LocalDateTime createdAt;
}