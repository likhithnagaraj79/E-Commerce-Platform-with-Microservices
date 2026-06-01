package com.ecommerce.notification.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import jakarta.mail.internet.MimeMessage;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;

    @Value("${notification.from-email}")
    private String fromEmail;

    @Value("${notification.from-name}")
    private String fromName;

    public void sendOrderConfirmation(String userId, String orderId, Map<String, Object> data) {
        Context ctx = new Context();
        ctx.setVariable("orderId", orderId);
        ctx.setVariable("totalAmount", data.get("totalAmount"));
        ctx.setVariable("status", data.get("status"));

        String html = templateEngine.process("order-confirmation", ctx);
        // In production, fetch user email from user-service or include in event
        sendEmail("customer@example.com", "Order Confirmed - #" + orderId.substring(0, 8), html);
    }

    public void sendOrderCancellation(String userId, String orderId, Map<String, Object> data) {
        Context ctx = new Context();
        ctx.setVariable("orderId", orderId);
        ctx.setVariable("reason", data.getOrDefault("reason", "N/A"));

        String html = templateEngine.process("order-cancellation", ctx);
        sendEmail("customer@example.com", "Order Cancelled - #" + orderId.substring(0, 8), html);
    }

    public void sendPaymentConfirmation(String userId, String orderId, Map<String, Object> data) {
        Context ctx = new Context();
        ctx.setVariable("orderId", orderId);
        ctx.setVariable("amount", data.get("amount"));

        String html = templateEngine.process("payment-confirmation", ctx);
        sendEmail("customer@example.com", "Payment Confirmed - #" + orderId.substring(0, 8), html);
    }

    private void sendEmail(String to, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Email sent to {} — {}", to, subject);
        } catch (Exception e) {
            log.error("Failed to send email to {}: {}", to, e.getMessage());
        }
    }
}
