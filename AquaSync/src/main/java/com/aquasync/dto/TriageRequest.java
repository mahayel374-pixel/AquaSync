package com.aquasync.dto;

import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.Priority;
import lombok.Data;

@Data
public class TriageRequest {
    private Priority priority;
    private Integer priorityScore;
    private IssueStatus status;
    private Boolean markedFake;
    private String notes;
}
