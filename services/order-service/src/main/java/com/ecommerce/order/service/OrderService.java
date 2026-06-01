package com.ecommerce.order.service;

import com.ecommerce.order.dto.*;
import com.ecommerce.order.exception.OrderNotFoundException;
import com.ecommerce.order.model.*;
import com.ecommerce.order.outbox.OutboxEvent;
import com.ecommerce.order.outbox.OutboxRepository;
import com.ecommerce.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final OutboxRepository outboxRepository;
    private final WebClient productServiceClient;

    @Transactional
    public OrderResponse placeOrder(UUID userId, CreateOrderRequest request) {
        // Fetch product details and build order items
        List<OrderItem> items = request.getItems().stream().map(itemReq -> {
            UUID productId = UUID.fromString(itemReq.getProductId());

            // Call product service to get price (with circuit breaker via WebClient)
            Map<?, ?> product = productServiceClient.get()
                    .uri("/api/v1/products/{id}", productId)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            if (product == null) throw new RuntimeException("Product not found: " + productId);

            BigDecimal unitPrice = new BigDecimal(product.get("price").toString());
            String productName = product.get("name").toString();
            String sku = product.get("sku").toString();
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.getQuantity()));

            return OrderItem.builder()
                    .productId(productId)
                    .productName(productName)
                    .sku(sku)
                    .unitPrice(unitPrice)
                    .quantity(itemReq.getQuantity())
                    .subtotal(subtotal)
                    .build();
        }).collect(Collectors.toList());

        BigDecimal total = items.stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Order order = Order.builder()
                .userId(userId)
                .shippingAddress(request.getShippingAddress())
                .notes(request.getNotes())
                .totalAmount(total)
                .build();

        items.forEach(item -> item.setOrder(order));
        order.setItems(items);

        Order saved = orderRepository.save(order);

        // Reserve stock for each item via product service
        items.forEach(item -> {
            productServiceClient.post()
                    .uri("/api/v1/products/{id}/reserve", item.getProductId())
                    .bodyValue(Map.of("quantity", item.getQuantity()))
                    .retrieve()
                    .toBodilessEntity()
                    .block();
        });

        // Publish ORDER_PLACED via Outbox (triggers payment in saga)
        List<Map<String, Object>> itemPayloads = items.stream().map(i -> Map.<String, Object>of(
                "productId", i.getProductId().toString(),
                "quantity", i.getQuantity(),
                "unitPrice", i.getUnitPrice().toString()
        )).collect(Collectors.toList());

        OutboxEvent outbox = OutboxEvent.builder()
                .aggregateType("Order")
                .aggregateId(saved.getId().toString())
                .eventType("ORDER_PLACED")
                .payload(Map.of(
                        "orderId", saved.getId().toString(),
                        "userId", userId.toString(),
                        "totalAmount", total.toString(),
                        "items", itemPayloads
                ))
                .build();
        outboxRepository.save(outbox);

        log.info("Order placed: {} for user {}", saved.getId(), userId);
        return toResponse(saved);
    }

    public OrderResponse getOrder(UUID orderId, UUID userId) {
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new OrderNotFoundException("Order not found: " + orderId));

        if (!order.getUserId().equals(userId)) {
            throw new OrderNotFoundException("Order not found for this user");
        }

        return toResponse(order);
    }

    public com.ecommerce.order.dto.PageResponse<OrderResponse> getUserOrders(
            UUID userId, int page, int size) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Order> orderPage = orderRepository.findByUserId(userId, pageable);

        List<OrderResponse> content = orderPage.getContent().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());

        return com.ecommerce.order.dto.PageResponse.<OrderResponse>builder()
                .content(content)
                .page(page)
                .size(size)
                .totalElements(orderPage.getTotalElements())
                .totalPages(orderPage.getTotalPages())
                .last(orderPage.isLast())
                .build();
    }

    @Transactional
    public OrderResponse cancelOrder(UUID orderId, UUID userId) {
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new OrderNotFoundException("Order not found: " + orderId));

        if (!order.getUserId().equals(userId)) {
            throw new OrderNotFoundException("Order not found for this user");
        }

        if (order.getStatus() == OrderStatus.SHIPPED || order.getStatus() == OrderStatus.DELIVERED) {
            throw new IllegalStateException("Cannot cancel order in status: " + order.getStatus());
        }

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
                        "orderId", orderId.toString(),
                        "userId", userId.toString(),
                        "reason", "Customer cancelled"
                ))
                .build();
        outboxRepository.save(outbox);

        return toResponse(order);
    }

    private OrderResponse toResponse(Order o) {
        List<OrderResponse.OrderItemResponse> itemResponses = o.getItems().stream()
                .map(i -> OrderResponse.OrderItemResponse.builder()
                        .id(i.getId())
                        .productId(i.getProductId())
                        .productName(i.getProductName())
                        .sku(i.getSku())
                        .unitPrice(i.getUnitPrice())
                        .quantity(i.getQuantity())
                        .subtotal(i.getSubtotal())
                        .build())
                .collect(Collectors.toList());

        return OrderResponse.builder()
                .id(o.getId())
                .userId(o.getUserId())
                .status(o.getStatus().name())
                .totalAmount(o.getTotalAmount())
                .shippingAddress(o.getShippingAddress())
                .notes(o.getNotes())
                .items(itemResponses)
                .createdAt(o.getCreatedAt())
                .updatedAt(o.getUpdatedAt())
                .build();
    }
}
