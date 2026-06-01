package com.ecommerce.order.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data @NoArgsConstructor @AllArgsConstructor
public class OrderPlacedEvent {
    private UUID orderId;
    private UUID userId;
    private BigDecimal totalAmount;
    private List<OrderItemEvent> items;

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class OrderItemEvent {
        private UUID productId;
        private int quantity;
        private BigDecimal unitPrice;
    }
}
