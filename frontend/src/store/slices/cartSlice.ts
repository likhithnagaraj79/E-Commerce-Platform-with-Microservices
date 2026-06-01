import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Cart, CartItem, Product } from '../../types';

const loadCart = (): Cart => {
  try {
    const stored = localStorage.getItem('cart');
    if (stored) return JSON.parse(stored);
  } catch {}
  return { items: [], totalItems: 0, totalAmount: 0 };
};

const saveCart = (cart: Cart) => {
  localStorage.setItem('cart', JSON.stringify(cart));
};

const recalculate = (items: CartItem[]): Pick<Cart, 'totalItems' | 'totalAmount'> => ({
  totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
  totalAmount: items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
});

const cartSlice = createSlice({
  name: 'cart',
  initialState: loadCart(),
  reducers: {
    addToCart: (state, action: PayloadAction<{ product: Product; quantity: number }>) => {
      const { product, quantity } = action.payload;
      const existing = state.items.find((i) => i.productId === product.id);

      if (existing) {
        existing.quantity += quantity;
      } else {
        state.items.push({ productId: product.id, product, quantity });
      }

      const calc = recalculate(state.items);
      state.totalItems = calc.totalItems;
      state.totalAmount = calc.totalAmount;
      saveCart(state);
    },

    updateQuantity: (state, action: PayloadAction<{ productId: string; quantity: number }>) => {
      const item = state.items.find((i) => i.productId === action.payload.productId);
      if (item) {
        if (action.payload.quantity <= 0) {
          state.items = state.items.filter((i) => i.productId !== action.payload.productId);
        } else {
          item.quantity = action.payload.quantity;
        }
      }
      const calc = recalculate(state.items);
      state.totalItems = calc.totalItems;
      state.totalAmount = calc.totalAmount;
      saveCart(state);
    },

    removeFromCart: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((i) => i.productId !== action.payload);
      const calc = recalculate(state.items);
      state.totalItems = calc.totalItems;
      state.totalAmount = calc.totalAmount;
      saveCart(state);
    },

    clearCart: (state) => {
      state.items = [];
      state.totalItems = 0;
      state.totalAmount = 0;
      localStorage.removeItem('cart');
    },
  },
});

export const { addToCart, updateQuantity, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
