package com.aquasync.reporter.dto;

import com.aquasync.entity.IssueCategory;
import com.aquasync.entity.Priority;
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

    private Priority priority;

    private LocalDateTime observedAt;

    // Optional photo URL
    private String fileUrl;
}