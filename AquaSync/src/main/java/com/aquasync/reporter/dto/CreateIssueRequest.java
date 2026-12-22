package com.aquasync.reporter.dto;

import com.aquasync.entity.AffectedZone;
import com.aquasync.entity.EstimatedSeverity;
import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.Priority;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class CreateIssueRequest {

    @NotNull(message = "Category is required")
    private IssueCategory category;

    @NotBlank(message = "Description is required")
    private String description;

    @NotNull(message = "Latitude is required")
    @DecimalMin(value = "-90.0", message = "Latitude must be between -90 and 90")
    @DecimalMax(value = "90.0", message = "Latitude must be between -90 and 90")
    private BigDecimal latitude;

    @NotNull(message = "Longitude is required")
    @DecimalMin(value = "-180.0", message = "Longitude must be between -180 and 180")
    @DecimalMax(value = "180.0", message = "Longitude must be between -180 and 180")
    private BigDecimal longitude;

    @NotBlank(message = "Address is required")
    private String address;

    // Optional: e.g., RESIDENTIAL, MARKET, HOSPITAL_OR_SCHOOL
    private String affectedFacility;

    // Optional legacy field; backend derives affectedCount if omitted
    @Min(value = 1, message = "At least 1 person must be affected")
    private Integer affectedCount;

    // Preferred server-scoring fields
    private EstimatedSeverity estimatedSeverity;
    private AffectedZone affectedZone;
    private Boolean nearCriticalFacility;
    private String criticalFacilityType;
    private Boolean declarationAccepted;

    // Legacy optional severity hint (backend always computes official priority)
    private Priority priority;

    // Observed date/time (defaults to now on server if omitted)
    private LocalDateTime observedAt;

    // Optional photo URL
    private String fileUrl;
}
