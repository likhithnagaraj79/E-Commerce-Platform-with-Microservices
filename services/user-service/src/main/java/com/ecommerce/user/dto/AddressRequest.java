package com.ecommerce.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AddressRequest {
    private String label;

    @NotBlank private String street;
    @NotBlank private String city;
    private String state;
    @NotBlank private String zipCode;
    @NotBlank private String country;
    private boolean isDefault;
}
