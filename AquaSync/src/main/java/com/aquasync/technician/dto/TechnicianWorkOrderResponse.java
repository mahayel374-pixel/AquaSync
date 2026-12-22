package com.aquasync.technician.dto;

import com.aquasync.entity.AffectedZone;
import com.aquasync.entity.EstimatedSeverity;
import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class TechnicianWorkOrderResponse {
    private Long workOrderId;
    private Long issueId;
    private String reporterName;
    private IssueCategory category;
    private String description;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private String address;
    private String googleMapsUrl;
    private Priority priority;
    private Integer priorityScore;
    private IssueStatus status;
    private EstimatedSeverity estimatedSeverity;
    private AffectedZone affectedZone;
    private Boolean nearCriticalFacility;
    private String criticalFacilityType;
    private Boolean declarationAccepted;
    private Boolean markedFake;
    private String affectedFacility;
    private LocalDateTime dueAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String photoUrl;
    private List<Map<String, Object>> media;
    private Map<String, Object> resolution;
}
