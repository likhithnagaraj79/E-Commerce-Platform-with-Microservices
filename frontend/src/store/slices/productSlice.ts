import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { productService } from '../../services/productService';
import { PageResponse, Product, SearchFilters } from '../../types';

interface ProductState {
  products: PageResponse<Product> | null;
  currentProduct: Product | null;
  searchResults: PageResponse<Product> | null;
  suggestions: Product[];
  loading: boolean;
  searchLoading: boolean;
  error: string | null;
}

const initialState: ProductState = {
  products: null,
  currentProduct: null,
  searchResults: null,
  suggestions: [],
  loading: false,
  searchLoading: false,
  error: null,
};

export const fetchProducts = createAsyncThunk(
  'products/fetchAll',
  async ({ page = 0, size = 20 }: { page?: number; size?: number } = {}) => {
    return productService.getProducts(page, size);
  }
);

export const fetchProduct = createAsyncThunk('products/fetchOne', async (id: string) => {
  return productService.getProduct(id);
});

export const searchProducts = createAsyncThunk(
  'products/search',
  async (filters: SearchFilters) => {
    return productService.search(filters);
  }
);

export const fetchSuggestions = createAsyncThunk(
  'products/suggest',
  async (prefix: string) => {
    return productService.suggest(prefix);
  }
);

const productSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    clearSearch: (state) => {
      state.searchResults = null;
      state.suggestions = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to fetch products';
      })
      .addCase(fetchProduct.pending, (state) => { state.loading = true; })
      .addCase(fetchProduct.fulfilled, (state, action) => {
        state.loading = false;
        state.currentProduct = action.payload;
      })
      .addCase(fetchProduct.rejected, (state) => { state.loading = false; })
      .addCase(searchProducts.pending, (state) => { state.searchLoading = true; })
      .addCase(searchProducts.fulfilled, (state, action) => {
        state.searchLoading = false;
        state.searchResults = action.payload;
      })
      .addCase(searchProducts.rejected, (state) => { state.searchLoading = false; })
      .addCase(fetchSuggestions.fulfilled, (state, action) => {
        state.suggestions = action.payload;
      });
  },
});

export const { clearSearch } = productSlice.actions;
export default productSlice.reducer;
