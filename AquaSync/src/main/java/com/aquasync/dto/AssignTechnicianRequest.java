package com.aquasync.dto;

import com.aquasync.entity.Priority;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AssignTechnicianRequest {
    private Long technicianId;
    private Priority priority;
    private LocalDateTime dueAt;
    private String notes;
}
