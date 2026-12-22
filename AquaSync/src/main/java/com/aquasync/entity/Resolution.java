package com.aquasync.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "resolutions")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Resolution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "work_order_id", nullable = false, unique = true)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private WorkOrder workOrder;

    @Column(nullable = false, length = 1000)
    private String repairNotes;

    @Column(nullable = false)
    private String evidenceUrl;

    private LocalDateTime resolvedAt;

    @PrePersist
    protected void onCreate() {
        this.resolvedAt = LocalDateTime.now();
    }
}