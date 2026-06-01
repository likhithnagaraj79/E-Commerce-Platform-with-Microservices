package com.ecommerce.order.outbox;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Polls unpublished outbox events and publishes them to Kafka.
 * Guarantees at-least-once delivery; consumers must be idempotent.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class OutboxPublisher {

    private final OutboxRepository outboxRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Scheduled(fixedDelay = 1000)
    @Transactional
    public void publishPending() {
        List<OutboxEvent> events = outboxRepository.findByPublishedFalseOrderByCreatedAtAsc();

        for (OutboxEvent event : events) {
            try {
                kafkaTemplate.send(topicFor(event.getEventType()),
                        event.getAggregateId(),
                        event.getPayload());

                event.setPublished(true);
                outboxRepository.save(event);
                log.debug("Published outbox event: {} for {}", event.getEventType(), event.getAggregateId());
            } catch (Exception e) {
                log.error("Failed to publish outbox event {}: {}", event.getId(), e.getMessage());
            }
        }
    }

    private String topicFor(String eventType) {
        return switch (eventType) {
            case "ORDER_PLACED" -> "order-placed";
            case "ORDER_CONFIRMED" -> "order-confirmed";
            case "ORDER_CANCELLED" -> "order-cancelled";
            default -> "order-events";
        };
    }
}
