package com.ecommerce.order.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data @NoArgsConstructor @AllArgsConstructor
public class PaymentDoneEvent {
    private UUID orderId;
    private String paymentIntentId;
    private BigDecimal amount;
}
