package com.ecommerce.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class CreateOrderRequest {
    @NotEmpty @Valid
    private List<OrderItemRequest> items;

    @NotNull
    private Map<String, String> shippingAddress;

    private String notes;

    @Data
    public static class OrderItemRequest {
        @NotNull private String productId;
        @NotNull private Integer quantity;
    }
}
