package com.aquasync.reporter.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PhotoMetaData {
    private BigDecimal latitude;
    private BigDecimal longitude;
    private LocalDateTime observedAt;
}
