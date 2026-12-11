
package com.example.backend.service;

import com.example.backend.entity.Complaint;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class PriorityDetectionService {

    public void detectPriority(Complaint complaint) {

        String text = (
                safe(complaint.getTitle()) + " " +
                safe(complaint.getDescription()) + " " +
                safe(complaint.getCategory())
        ).toLowerCase(Locale.ROOT);

        // CRITICAL priority
        if (containsAny(text,
                "fire",
                "smoke",
                "gas leak",
                "electric shock",
                "life threatening",
                "serious accident",
                "emergency",
                "building collapse")) {

            complaint.setPriority("CRITICAL");
            complaint.setPriorityReason(
                    "Critical safety or emergency-related keywords detected."
            );
        }

        // HIGH priority
        else if (containsAny(text,
                "water supply stopped",
                "no water",
                "electricity failure",
                "power outage",
                "security threat",
                "major internet outage",
                "urgent",
                "road blocked",
                "sewage overflow")) {

            complaint.setPriority("HIGH");
            complaint.setPriorityReason(
                    "Major service disruption or urgent issue detected."
            );
        }

        // LOW priority
        else if (containsAny(text,
                "suggestion",
                "feedback",
                "information request",
                "general inquiry",
                "minor improvement")) {

            complaint.setPriority("LOW");
            complaint.setPriorityReason(
                    "General inquiry, suggestion or minor issue detected."
            );
        }

        // MEDIUM priority (default)
        else {

            complaint.setPriority("MEDIUM");
            complaint.setPriorityReason(
                    "Normal complaint assigned medium priority by default."
            );
        }
    }

    private String safe(String value) {
        return value == null ? "" : value;
    }

    private boolean containsAny(String text, String... keywords) {

        for (String keyword : keywords) {
            if (text.contains(keyword)) {
                return true;
            }
        }

        return false;
    }
}
