package com.aquasync.dto;

import lombok.Data;

@Data
public class DuplicateRequest {
    private Long canonicalIssueId;
    private String notes;
}
