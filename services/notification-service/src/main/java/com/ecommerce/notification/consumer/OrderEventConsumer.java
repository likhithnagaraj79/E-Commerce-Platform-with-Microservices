package com.ecommerce.notification.consumer;

import com.ecommerce.notification.service.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderEventConsumer {

    private final EmailService emailService;

    @KafkaListener(topics = "order-confirmed", groupId = "notification-service-group")
    public void onOrderConfirmed(Map<String, Object> event, Acknowledgment ack) {
        try {
            String orderId = event.get("orderId").toString();
            String userId = event.get("userId").toString();

            log.info("Sending order confirmation for order: {}", orderId);
            emailService.sendOrderConfirmation(userId, orderId, event);
            ack.acknowledge();
        } catch (Exception e) {
            log.error("Failed to process order-confirmed event", e);
        }
    }

    @KafkaListener(topics = "order-cancelled", groupId = "notification-service-group")
    public void onOrderCancelled(Map<String, Object> event, Acknowledgment ack) {
        try {
            String orderId = event.get("orderId").toString();
            String userId = event.get("userId").toString();

            log.info("Sending order cancellation for order: {}", orderId);
            emailService.sendOrderCancellation(userId, orderId, event);
            ack.acknowledge();
        } catch (Exception e) {
            log.error("Failed to process order-cancelled event", e);
        }
    }

    @KafkaListener(topics = "payment-done", groupId = "notification-service-group")
    public void onPaymentDone(Map<String, Object> event, Acknowledgment ack) {
        try {
            String orderId = event.get("orderId").toString();
            log.info("Sending payment confirmation for order: {}", orderId);
            emailService.sendPaymentConfirmation(event.get("userId").toString(), orderId, event);
            ack.acknowledge();
        } catch (Exception e) {
            log.error("Failed to process payment-done event", e);
        }
    }
}
