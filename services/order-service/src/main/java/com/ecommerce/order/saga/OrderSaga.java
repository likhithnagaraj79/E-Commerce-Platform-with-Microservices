package com.ecommerce.order.saga;

import com.ecommerce.order.event.*;
import com.ecommerce.order.model.Order;
import com.ecommerce.order.model.OrderStatus;
import com.ecommerce.order.outbox.OutboxEvent;
import com.ecommerce.order.outbox.OutboxRepository;
import com.ecommerce.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.Map;
import java.util.UUID;

/**
 * Choreography-based Saga for order lifecycle:
 *   PlaceOrder → reserve stock → charge payment → confirm → notify
 *   Any failure triggers compensating transactions.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class OrderSaga {

    private final OrderRepository orderRepository;
    private final OutboxRepository outboxRepository;
    private final WebClient productServiceClient;
    private final WebClient paymentServiceClient;

    // ── Step 1: Stock reserved → initiate payment ──────────────
    @KafkaListener(topics = "stock-reserved", groupId = "order-saga-group")
    @Transactional
    public void onStockReserved(StockReservedEvent event) {
        log.info("Saga: stock reserved for order {}", event.getOrderId());

        Order order = orderRepository.findById(event.getOrderId()).orElse(null);
        if (order == null) return;

        order.setStatus(OrderStatus.STOCK_RESERVED);
        orderRepository.save(order);

        paymentServiceClient.post()
                .uri("/api/v1/payments/process")
                .bodyValue(Map.of(
                        "orderId", order.getId().toString(),
                        "userId", order.getUserId().toString(),
                        "amount", order.getTotalAmount()
                ))
                .retrieve()
                .toBodilessEntity()
                .subscribe(
                        resp -> log.info("Payment initiated for order {}", order.getId()),
                        err  -> compensate(order, "Payment initiation failed: " + err.getMessage())
                );
    }

    // ── Step 2: Payment done → confirm order ───────────────────
    @KafkaListener(topics = "payment-done", groupId = "order-saga-group")
    @Transactional
    public void onPaymentDone(PaymentDoneEvent event) {
        log.info("Saga: payment done for order {}", event.getOrderId());

        Order order = orderRepository.findById(event.getOrderId()).orElse(null);
        if (order == null) return;

        order.setStatus(OrderStatus.CONFIRMED);
        orderRepository.save(order);

        // Confirm stock deduction
        order.getItems().forEach(item ->
            productServiceClient.post()
                    .uri("/api/v1/products/{id}/confirm", item.getProductId())
                    .bodyValue(Map.of("quantity", item.getQuantity()))
                    .retrieve().toBodilessEntity().subscribe()
        );

        // Publish ORDER_CONFIRMED via outbox
        OutboxEvent outbox = OutboxEvent.builder()
                .aggregateType("Order")
                .aggregateId(order.getId().toString())
                .eventType("ORDER_CONFIRMED")
                .payload(Map.of(
                        "orderId", order.getId().toString(),
                        "userId", order.getUserId().toString(),
                        "totalAmount", order.getTotalAmount().toString(),
                        "status", "CONFIRMED"
                ))
                .build();
        outboxRepository.save(outbox);
    }

    // ── Step 3: Payment failed → release stock (compensation) ──
    @KafkaListener(topics = "payment-failed", groupId = "order-saga-group")
    @Transactional
    public void onPaymentFailed(PaymentFailedEvent event) {
        log.warn("Saga: payment failed for order {}", event.getOrderId());
        Order order = orderRepository.findById(event.getOrderId()).orElse(null);
        if (order != null) {
            compensate(order, "Payment failed");
        }
    }

    private void compensate(Order order, String reason) {
        log.warn("Compensating order {}: {}", order.getId(), reason);
        order.setStatus(OrderStatus.CANCELLED);
        orderRepository.save(order);

        // Release reserved stock
        order.getItems().forEach(item ->
            productServiceClient.post()
                    .uri("/api/v1/products/{id}/release", item.getProductId())
                    .bodyValue(Map.of("quantity", item.getQuantity()))
                    .retrieve().toBodilessEntity().subscribe()
        );

        OutboxEvent outbox = OutboxEvent.builder()
                .aggregateType("Order")
                .aggregateId(order.getId().toString())
                .eventType("ORDER_CANCELLED")
                .payload(Map.of(
                        "orderId", order.getId().toString(),
                        "userId", order.getUserId().toString(),
                        "reason", reason
                ))
                .build();
        outboxRepository.save(outbox);
    }
}
