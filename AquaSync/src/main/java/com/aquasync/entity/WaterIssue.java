package com.aquasync.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "water_issues")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WaterIssue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reporter_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private User reporter;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private IssueCategory category;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(precision = 10, scale = 7, nullable = false)
    private BigDecimal latitude;

    @Column(precision = 10, scale = 7, nullable = false)
    private BigDecimal longitude;

    @Column(nullable = false)
    private String address;

    // For fair priority scoring (e.g., RESIDENTIAL, MARKET, HOSPITAL_OR_SCHOOL)
    private String affectedFacility;

    @Enumerated(EnumType.STRING)
    private Priority priority;

    private Integer priorityScore;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private IssueStatus status;

    // Self-reference if marked as duplicate of a canonical issue
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "duplicate_of_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private WaterIssue duplicateOf;

    @Builder.Default
    private Integer affectedCount = 1;

    @Builder.Default
    private Integer reopenCount = 0;

    private LocalDateTime observedAt;
    private LocalDateTime photoCapturedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Enumerated(EnumType.STRING)
    private EstimatedSeverity estimatedSeverity;

    @Enumerated(EnumType.STRING)
    private AffectedZone affectedZone;

    private Boolean nearCriticalFacility;
    private String criticalFacilityType;

    @Builder.Default
    private Boolean declarationAccepted = false;

    @Builder.Default
    private Boolean markedFake = false;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) this.status = IssueStatus.OPEN;
        if (this.priority == null) this.priority = Priority.MEDIUM;
        if (this.affectedCount == null) this.affectedCount = 1;
        if (this.reopenCount == null) this.reopenCount = 0;
        if (this.declarationAccepted == null) this.declarationAccepted = false;
        if (this.markedFake == null) this.markedFake = false;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}