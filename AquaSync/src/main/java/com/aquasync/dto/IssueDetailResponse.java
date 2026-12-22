package com.aquasync.dto;

import com.aquasync.entity.AffectedZone;
import com.aquasync.entity.EstimatedSeverity;
import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IssueDetailResponse {
    private Long id;
    private Long reporterId;
    private String reporterName;
    private String reporterEmail;
    private IssueCategory category;
    private String description;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private String address;
    private String affectedFacility;
    private Priority priority;
    private Integer priorityScore;
    private IssueStatus status;
    private EstimatedSeverity estimatedSeverity;
    private AffectedZone affectedZone;
    private Boolean nearCriticalFacility;
    private String criticalFacilityType;
    private Boolean declarationAccepted;
    private Boolean markedFake;
    private Long duplicateOfId;
    private Integer duplicateCount;
    private Integer affectedCount;
    private Integer reopenCount;
    private LocalDateTime observedAt;
    private LocalDateTime photoCapturedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String photoUrl;
    private List<Map<String, Object>> media;
    private List<Map<String, Object>> events;
    private Map<String, Object> workOrder;
    private Map<String, Object> resolution;
    private List<Map<String, Object>> feedback;
    private Boolean hasFeedback;
}
