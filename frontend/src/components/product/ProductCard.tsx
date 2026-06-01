import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCartIcon, StarIcon } from '@heroicons/react/24/solid';
import { useAppDispatch } from '../../store';
import { addToCart } from '../../store/slices/cartSlice';
import { Product } from '../../types';
import toast from 'react-hot-toast';

interface Props {
  product: Product;
}

export default function ProductCard({ product }: Props) {
  const dispatch = useAppDispatch();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.availableQuantity === 0) return;
    dispatch(addToCart({ product, quantity: 1 }));
    toast.success(`${product.name} added to cart`);
  };

  const isOutOfStock = product.availableQuantity === 0;

  return (
    <Link to={`/products/${product.id}`} className="card group hover:shadow-md transition-shadow">
      <div className="aspect-square bg-gray-100 overflow-hidden">
        {product.imageUrls[0] ? (
          <img
            src={product.imageUrls[0]}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-4xl">📦</div>
        )}
      </div>

      <div className="p-4">
        {product.brand && (
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{product.brand}</p>
        )}
        <h3 className="font-medium text-gray-900 line-clamp-2 mb-2 group-hover:text-primary-600 transition-colors">
          {product.name}
        </h3>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-gray-900">${product.price.toFixed(2)}</span>
            {isOutOfStock && (
              <span className="ml-2 text-xs text-red-500 font-medium">Out of stock</span>
            )}
          </div>
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className="p-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Add to cart"
          >
            <ShoppingCartIcon className="h-4 w-4" />
          </button>
        </div>

        {product.availableQuantity > 0 && product.availableQuantity <= 10 && (
          <p className="text-xs text-amber-600 mt-1">Only {product.availableQuantity} left</p>
        )}
      </div>
    </Link>
  );
}
