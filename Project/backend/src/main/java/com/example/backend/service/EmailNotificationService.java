
package com.example.backend.service;

import com.example.backend.entity.Complaint;
import com.example.backend.entity.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailNotificationService {

    private static final Logger logger =
            LoggerFactory.getLogger(EmailNotificationService.class);

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean emailEnabled;

    @Value("${app.mail.from:}")
    private String fromEmail;

    public EmailNotificationService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    private void sendEmail(String to, String subject, String body) {

        if (!emailEnabled) {
            logger.info("Email notifications are disabled.");
            return;
        }

        try {
            SimpleMailMessage mail = new SimpleMailMessage();

            if (fromEmail != null && !fromEmail.isBlank()) {
                mail.setFrom(fromEmail);
            }

            mail.setTo(to);
            mail.setSubject(subject);
            mail.setText(body);

            mailSender.send(mail);

            logger.info("Email notification sent to {}", to);

        } catch (MailException exception) {
            logger.error("Unable to send email notification", exception);
        }
    }

    public void sendComplaintSubmitted(
            user recipient,
            Complaint complaint) {

        String subject =
                "Complaint Submitted Successfully";

        String body =
                "Hello " + recipient.getName() + ",\n\n" +
                "Your complaint has been submitted successfully.\n\n" +
                "Complaint ID: " + complaint.getId() + "\n" +
                "Title: " + complaint.getTitle() + "\n" +
                "Category: " + complaint.getCategory() + "\n" +
                "Status: " + complaint.getStatus() + "\n\n" +
                "You can track your complaint by logging into the portal.\n\n" +
                "Regards,\nComplaint Management Team";

        sendEmail(recipient.getEmail(), subject, body);
    }

    public void sendStatusUpdated(
            user recipient,
            Complaint complaint) {

        String subject =
                "Complaint Status Updated";

        String body =
                "Hello " + recipient.getName() + ",\n\n" +
                "The status of your complaint has been updated.\n\n" +
                "Complaint ID: " + complaint.getId() + "\n" +
                "Title: " + complaint.getTitle() + "\n" +
                "New Status: " + complaint.getStatus() + "\n\n" +
                "Please log in to the portal for more details.\n\n" +
                "Regards,\nComplaint Management Team";

        sendEmail(recipient.getEmail(), subject, body);
    }
}
