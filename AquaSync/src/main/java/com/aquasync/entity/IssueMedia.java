package com.aquasync.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "issue_media")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueMedia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "issue_id", nullable = false)
    private WaterIssue issue;

    @Column(nullable = false)
    private String fileUrl;

    private String mediaType; // e.g., BEFORE_PHOTO, AFTER_PHOTO

    private LocalDateTime uploadedAt;

    @PrePersist
    protected void onCreate() {
        this.uploadedAt = LocalDateTime.now();
    }
}