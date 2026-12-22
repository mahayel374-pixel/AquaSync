package com.aquasync.repository;

import com.aquasync.entity.IssueStatus;
import com.aquasync.entity.WorkOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long> {
    Optional<WorkOrder> findByIssueId(Long issueId);
    List<WorkOrder> findByTechnicianId(Long technicianId);
    List<WorkOrder> findByTechnicianIdOrderByIdDesc(Long technicianId);

    long countByTechnicianId(Long technicianId);
    long countByTechnicianIdAndIssueStatus(Long technicianId, IssueStatus status);
    boolean existsByTechnicianIdAndIssueStatusIn(Long technicianId, List<IssueStatus> activeStatuses);
    boolean existsByIssueId(Long issueId);
    long countByStatusIn(List<IssueStatus> statuses);
}