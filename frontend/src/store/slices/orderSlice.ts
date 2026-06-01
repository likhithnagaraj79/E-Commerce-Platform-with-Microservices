import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { orderService } from '../../services/orderService';
import { Order, PageResponse } from '../../types';

interface OrderState {
  orders: PageResponse<Order> | null;
  currentOrder: Order | null;
  loading: boolean;
  error: string | null;
}

const initialState: OrderState = {
  orders: null,
  currentOrder: null,
  loading: false,
  error: null,
};

export const placeOrder = createAsyncThunk(
  'orders/place',
  async (
    {
      data,
      userId,
    }: {
      data: {
        items: { productId: string; quantity: number }[];
        shippingAddress: Record<string, string>;
        notes?: string;
      };
      userId: string;
    },
    { rejectWithValue }
  ) => {
    try {
      return await orderService.placeOrder(data, userId);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.detail ?? 'Failed to place order');
    }
  }
);

export const fetchUserOrders = createAsyncThunk(
  'orders/fetchAll',
  async ({ userId, page = 0 }: { userId: string; page?: number }) => {
    return orderService.getUserOrders(userId, page);
  }
);

export const fetchOrder = createAsyncThunk(
  'orders/fetchOne',
  async ({ orderId, userId }: { orderId: string; userId: string }) => {
    return orderService.getOrder(orderId, userId);
  }
);

export const cancelOrder = createAsyncThunk(
  'orders/cancel',
  async ({ orderId, userId }: { orderId: string; userId: string }) => {
    return orderService.cancelOrder(orderId, userId);
  }
);

const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    clearError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(placeOrder.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(placeOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload;
      })
      .addCase(placeOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchUserOrders.pending, (state) => { state.loading = true; })
      .addCase(fetchUserOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = action.payload;
      })
      .addCase(fetchUserOrders.rejected, (state) => { state.loading = false; })
      .addCase(fetchOrder.fulfilled, (state, action) => {
        state.currentOrder = action.payload;
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.currentOrder = action.payload;
        if (state.orders) {
          state.orders.content = state.orders.content.map((o) =>
            o.id === action.payload.id ? action.payload : o
          );
        }
      });
  },
});

export const { clearError } = orderSlice.actions;
export default orderSlice.reducer;
