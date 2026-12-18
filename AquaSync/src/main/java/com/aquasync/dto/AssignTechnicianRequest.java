package com.aquasync.dto;

import com.aquasync.entity.Priority;
import lombok.Data;

@Data
public class AssignTechnicianRequest {
    private Long technicianId;
    private Priority priority;
    private String notes;
}
