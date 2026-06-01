import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchProducts, searchProducts } from '../store/slices/productSlice';
import ProductGrid from '../components/product/ProductGrid';
import ReactPaginate from 'react-paginate';

export default function ProductsPage() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, searchResults, loading, searchLoading } = useAppSelector((s) => s.products);

  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || undefined;
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (query || category) {
      dispatch(searchProducts({
        q: query || undefined,
        category,
        minPrice: minPrice ? parseFloat(minPrice) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
        page,
        size: 20,
      }));
    } else {
      dispatch(fetchProducts({ page, size: 20 }));
    }
  }, [query, category, page, dispatch]);

  const isSearchMode = !!(query || category);
  const displayData = isSearchMode ? searchResults : products;
  const isLoading = isSearchMode ? searchLoading : loading;

  const handlePriceFilter = () => {
    dispatch(searchProducts({
      q: query || undefined,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      page: 0,
      size: 20,
    }));
    setPage(0);
  };

  return (
    <div className="flex gap-8">
      {/* Sidebar Filters */}
      <aside className="w-60 shrink-0">
        <div className="card p-4 sticky top-24">
          <h3 className="font-semibold mb-4">Filters</h3>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">Price Range</label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="input text-sm"
              />
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="input text-sm"
              />
            </div>
            <button onClick={handlePriceFilter} className="btn-primary w-full text-sm">
              Apply
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {query ? `Results for "${query}"` : 'All Products'}
            </h1>
            {displayData && (
              <p className="text-sm text-gray-500 mt-1">
                {displayData.totalElements.toLocaleString()} products
              </p>
            )}
          </div>
        </div>

        <ProductGrid products={displayData?.content ?? []} loading={isLoading} />

        {displayData && displayData.totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <ReactPaginate
              pageCount={displayData.totalPages}
              pageRangeDisplayed={5}
              marginPagesDisplayed={1}
              onPageChange={({ selected }) => setPage(selected)}
              forcePage={page}
              containerClassName="flex gap-2"
              pageClassName="w-9 h-9 flex items-center justify-center border rounded-lg text-sm hover:bg-gray-50 cursor-pointer"
              activeClassName="!bg-primary-500 !text-white !border-primary-500"
              previousLabel="‹"
              nextLabel="›"
              previousClassName="w-9 h-9 flex items-center justify-center border rounded-lg hover:bg-gray-50 cursor-pointer"
              nextClassName="w-9 h-9 flex items-center justify-center border rounded-lg hover:bg-gray-50 cursor-pointer"
            />
          </div>
        )}
      </div>
    </div>
  );
}
