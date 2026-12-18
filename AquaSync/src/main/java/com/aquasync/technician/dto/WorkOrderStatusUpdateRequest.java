package com.aquasync.technician.dto;

import com.aquasync.entity.IssueStatus;
import lombok.Data;

@Data
public class WorkOrderStatusUpdateRequest {
    private IssueStatus status;
    private String note;
}