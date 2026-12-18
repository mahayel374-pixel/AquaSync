package com.aquasync.technician.service;

import com.aquasync.technician.dto.ResolutionRequest;
import com.aquasync.technician.dto.TechnicianWorkOrderResponse;
import com.aquasync.technician.dto.WorkOrderStatusUpdateRequest;

import java.util.List;

public interface TechnicianService {
    List<TechnicianWorkOrderResponse> getAssignedWorkOrders(String technicianEmail);
    TechnicianWorkOrderResponse getWorkOrderById(Long workOrderId, String technicianEmail);
    TechnicianWorkOrderResponse updateWorkOrderStatus(Long workOrderId, WorkOrderStatusUpdateRequest request, String technicianEmail);
    TechnicianWorkOrderResponse submitResolution(Long workOrderId, ResolutionRequest request, String technicianEmail);
}