package com.aquasync.reporter.dto;

import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.Priority;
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
    private BigDecimal latitude;

    @NotNull(message = "Longitude is required")
    private BigDecimal longitude;

    @NotBlank(message = "Address is required")
    private String address;

    // Optional: e.g., RESIDENTIAL, MARKET, HOSPITAL_OR_SCHOOL
    private String affectedFacility;

    // 1. Estimated Affected People (entered by reporter)
    @NotNull(message = "Estimated affected people is required")
    @Min(value = 1, message = "At least 1 person must be affected")
    private Integer affectedCount;

    // 2. Estimated Severity (LOW, MEDIUM, HIGH, CRITICAL - entered by reporter)
    @NotNull(message = "Estimated severity is required")
    private Priority priority;

    // 3. Observed At (entered by reporter)
    @NotNull(message = "Observed date and time is required")
    private LocalDateTime observedAt;

    // Optional photo URL
    private String fileUrl;
}