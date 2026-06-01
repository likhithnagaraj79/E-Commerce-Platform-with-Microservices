package com.ecommerce.product.service;

import com.ecommerce.product.dto.*;
import com.ecommerce.product.event.ProductEvent;
import com.ecommerce.product.exception.DuplicateSkuException;
import com.ecommerce.product.exception.InsufficientStockException;
import com.ecommerce.product.exception.ResourceNotFoundException;
import com.ecommerce.product.model.*;
import com.ecommerce.product.repository.*;
import com.ecommerce.product.search.ProductDocument;
import com.ecommerce.product.search.ProductSearchRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductService {

    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final CategoryRepository categoryRepository;
    private final ProductSearchRepository searchRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        if (productRepository.existsBySku(request.getSku())) {
            throw new DuplicateSkuException("SKU already exists: " + request.getSku());
        }

        Category category = request.getCategoryId() != null
                ? categoryRepository.findById(request.getCategoryId()).orElseThrow(
                    () -> new ResourceNotFoundException("Category not found"))
                : null;

        Product product = Product.builder()
                .sku(request.getSku())
                .name(request.getName())
                .description(request.getDescription())
                .price(request.getPrice())
                .category(category)
                .brand(request.getBrand())
                .imageUrls(request.getImageUrls() != null
                        ? request.getImageUrls().toArray(new String[0]) : new String[0])
                .build();

        if (request.getAttributes() != null) {
            request.getAttributes().forEach((k, v) ->
                product.getAttributes().add(ProductAttribute.builder()
                        .product(product).key(k).value(v).build())
            );
        }

        Product saved = productRepository.save(product);

        Inventory inventory = Inventory.builder()
                .product(saved)
                .quantity(request.getInitialQuantity())
                .build();
        inventoryRepository.save(inventory);

        ProductResponse response = toResponse(saved, inventory);
        indexProduct(saved, inventory);

        kafkaTemplate.send("product-events", saved.getId().toString(),
                new ProductEvent("PRODUCT_CREATED", saved.getId(), saved.getName(), saved.getPrice()));

        return response;
    }

    @Cacheable(value = "products", key = "#id")
    public ProductResponse getProduct(UUID id) {
        Product product = productRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        Inventory inventory = inventoryRepository.findByProductId(id).orElse(null);
        return toResponse(product, inventory);
    }

    public PageResponse<ProductResponse> listProducts(int page, int size, String sortBy) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy).descending());
        Page<Product> productPage = productRepository.findByStatus(ProductStatus.ACTIVE, pageable);
        return toPageResponse(productPage);
    }

    public PageResponse<ProductResponse> listByCategory(UUID categoryId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Product> productPage = productRepository.findByCategoryIdAndStatus(
                categoryId, ProductStatus.ACTIVE, pageable);
        return toPageResponse(productPage);
    }

    @Transactional
    @CacheEvict(value = "products", key = "#id")
    public ProductResponse updateProduct(UUID id, ProductRequest request) {
        Product product = productRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));

        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setBrand(request.getBrand());
        if (request.getImageUrls() != null) {
            product.setImageUrls(request.getImageUrls().toArray(new String[0]));
        }

        Product saved = productRepository.save(product);
        Inventory inventory = inventoryRepository.findByProductId(id).orElse(null);

        indexProduct(saved, inventory);
        return toResponse(saved, inventory);
    }

    @Transactional
    public void reserveStock(UUID productId, int quantity) {
        int updated = inventoryRepository.reserveStock(productId, quantity);
        if (updated == 0) {
            throw new InsufficientStockException("Insufficient stock for product: " + productId);
        }
        searchRepository.findById(productId.toString()).ifPresent(doc -> {
            doc.setAvailableQuantity(doc.getAvailableQuantity() - quantity);
            searchRepository.save(doc);
        });
    }

    @Transactional
    public void releaseStock(UUID productId, int quantity) {
        inventoryRepository.releaseReservation(productId, quantity);
        searchRepository.findById(productId.toString()).ifPresent(doc -> {
            doc.setAvailableQuantity(doc.getAvailableQuantity() + quantity);
            searchRepository.save(doc);
        });
    }

    @Transactional
    public void confirmStock(UUID productId, int quantity) {
        inventoryRepository.confirmReservation(productId, quantity);
    }

    private void indexProduct(Product product, Inventory inventory) {
        Map<String, String> attrs = product.getAttributes().stream()
                .collect(Collectors.toMap(ProductAttribute::getKey, ProductAttribute::getValue));

        ProductDocument doc = ProductDocument.builder()
                .id(product.getId().toString())
                .name(product.getName())
                .description(product.getDescription())
                .sku(product.getSku())
                .price(product.getPrice())
                .categoryId(product.getCategory() != null ? product.getCategory().getId().toString() : null)
                .categoryName(product.getCategory() != null ? product.getCategory().getName() : null)
                .brand(product.getBrand())
                .status(product.getStatus().name())
                .availableQuantity(inventory != null ? inventory.getAvailable() : 0)
                .imageUrls(Arrays.asList(product.getImageUrls()))
                .attributes(attrs)
                .createdAt(product.getCreatedAt())
                .build();

        searchRepository.save(doc);
    }

    private ProductResponse toResponse(Product p, Inventory inv) {
        Map<String, String> attrs = p.getAttributes() != null
                ? p.getAttributes().stream().collect(Collectors.toMap(ProductAttribute::getKey, ProductAttribute::getValue))
                : Map.of();

        return ProductResponse.builder()
                .id(p.getId())
                .sku(p.getSku())
                .name(p.getName())
                .description(p.getDescription())
                .price(p.getPrice())
                .categoryId(p.getCategory() != null ? p.getCategory().getId().toString() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                .brand(p.getBrand())
                .imageUrls(Arrays.asList(p.getImageUrls()))
                .status(p.getStatus().name())
                .availableQuantity(inv != null ? inv.getAvailable() : 0)
                .totalQuantity(inv != null ? inv.getQuantity() : 0)
                .attributes(attrs)
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    private PageResponse<ProductResponse> toPageResponse(Page<Product> page) {
        List<ProductResponse> content = page.getContent().stream()
                .map(p -> {
                    Inventory inv = p.getInventory();
                    return toResponse(p, inv);
                })
                .collect(Collectors.toList());

        return PageResponse.<ProductResponse>builder()
                .content(content)
                .page(page.getNumber())
                .size(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }
}
