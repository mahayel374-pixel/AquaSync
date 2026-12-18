package com.aquasync.dto;

import lombok.Data;

@Data
public class PriorityCalculationRequest {
    // Expected values: 1 (low) to 5 (severe)
    private Integer estimatedSeverity;
    private Integer estimatedAffectedPeople;
    private Boolean criticalFacility;
}
