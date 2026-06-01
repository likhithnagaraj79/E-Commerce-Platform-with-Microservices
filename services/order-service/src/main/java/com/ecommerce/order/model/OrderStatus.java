package com.ecommerce.order.model;

public enum OrderStatus {
    PENDING,
    STOCK_RESERVED,
    PAYMENT_PROCESSING,
    PAYMENT_CONFIRMED,
    CONFIRMED,
    SHIPPED,
    DELIVERED,
    CANCELLED,
    REFUNDED
}
