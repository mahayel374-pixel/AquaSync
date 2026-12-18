package com.aquasync.dto;

import lombok.Data;

@Data
public class VerifyIssueRequest {
    private boolean approved;
    private String notes;
}
