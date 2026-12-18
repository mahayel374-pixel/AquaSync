package com.aquasync.reporter.util;

import com.aquasync.reporter.dto.PhotoMetaData;
import com.drew.imaging.ImageMetadataReader;
import com.drew.lang.GeoLocation;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifSubIFDDirectory;
import com.drew.metadata.exif.GpsDirectory;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;

public class ExifUtils {

    public static PhotoMetaData extractMetadata(MultipartFile file) {
        PhotoMetaData result = new PhotoMetaData();

        try (InputStream is = file.getInputStream()) {
            Metadata metadata = ImageMetadataReader.readMetadata(is);

            // 1. Extract GPS Latitude & Longitude
            GpsDirectory gpsDir = metadata.getFirstDirectoryOfType(GpsDirectory.class);
            if (gpsDir != null) {
                GeoLocation geoLocation = gpsDir.getGeoLocation();
                if (geoLocation != null && !geoLocation.isZero()) {
                    result.setLatitude(BigDecimal.valueOf(geoLocation.getLatitude())
                            .setScale(7, RoundingMode.HALF_UP));
                    result.setLongitude(BigDecimal.valueOf(geoLocation.getLongitude())
                            .setScale(7, RoundingMode.HALF_UP));
                }
            }

            // 2. Extract Photo Capture Timestamp
            ExifSubIFDDirectory exifDir = metadata.getFirstDirectoryOfType(ExifSubIFDDirectory.class);
            if (exifDir != null) {
                Date originalDate = exifDir.getDateOriginal();
                if (originalDate != null) {
                    result.setObservedAt(originalDate.toInstant()
                            .atZone(ZoneId.systemDefault())
                            .toLocalDateTime());
                }
            }
        } catch (Exception e) {
            // If image has no EXIF (e.g., screenshot or stripped WhatsApp photo), return empty metadata
            System.out.println("No EXIF metadata found: " + e.getMessage());
        }

        return result;
    }
}
