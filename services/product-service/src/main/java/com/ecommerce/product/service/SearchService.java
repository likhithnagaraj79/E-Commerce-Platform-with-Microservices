package com.ecommerce.product.service;

import com.ecommerce.product.dto.PageResponse;
import com.ecommerce.product.search.ProductDocument;
import com.ecommerce.product.search.ProductSearchRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHit;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.data.elasticsearch.core.query.Criteria;
import org.springframework.data.elasticsearch.core.query.CriteriaQuery;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SearchService {

    private final ProductSearchRepository searchRepository;
    private final ElasticsearchOperations elasticsearchOperations;

    public PageResponse<ProductDocument> search(String query, String category,
            BigDecimal minPrice, BigDecimal maxPrice, int page, int size) {

        Criteria criteria = new Criteria();

        if (query != null && !query.isBlank()) {
            criteria = criteria.and(
                new Criteria("name").matches(query)
                    .or(new Criteria("description").matches(query))
                    .or(new Criteria("brand").matches(query))
            );
        }

        if (category != null) {
            criteria = criteria.and(new Criteria("categoryName").is(category));
        }

        if (minPrice != null) {
            criteria = criteria.and(new Criteria("price").greaterThanEqual(minPrice));
        }

        if (maxPrice != null) {
            criteria = criteria.and(new Criteria("price").lessThanEqual(maxPrice));
        }

        criteria = criteria.and(new Criteria("status").is("ACTIVE"));

        CriteriaQuery criteriaQuery = new CriteriaQuery(criteria)
                .setPageable(PageRequest.of(page, size));

        SearchHits<ProductDocument> hits = elasticsearchOperations.search(criteriaQuery, ProductDocument.class);

        List<ProductDocument> content = hits.getSearchHits().stream()
                .map(SearchHit::getContent)
                .collect(Collectors.toList());

        long total = hits.getTotalHits();

        return PageResponse.<ProductDocument>builder()
                .content(content)
                .page(page)
                .size(size)
                .totalElements(total)
                .totalPages((int) Math.ceil((double) total / size))
                .last(page >= (int) Math.ceil((double) total / size) - 1)
                .build();
    }

    public List<ProductDocument> suggest(String prefix) {
        Page<ProductDocument> results = searchRepository
                .findByNameContainingOrDescriptionContaining(prefix, prefix, PageRequest.of(0, 5));
        return results.getContent();
    }
}
