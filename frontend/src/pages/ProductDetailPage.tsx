import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchProduct } from '../store/slices/productSlice';
import { addToCart } from '../store/slices/cartSlice';
import { ShoppingCartIcon, MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { currentProduct: product, loading } = useAppSelector((s) => s.products);
  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    if (id) dispatch(fetchProduct(id));
  }, [id, dispatch]);

  if (loading) return <Skeleton count={10} />;
  if (!product) return <div className="text-center py-16 text-gray-400">Product not found.</div>;

  const handleAddToCart = () => {
    dispatch(addToCart({ product, quantity: qty }));
    toast.success(`${product.name} added to cart!`);
  };

  return (
    <div className="grid md:grid-cols-2 gap-10">
      {/* Images */}
      <div>
        <div className="aspect-square bg-gray-100 rounded-xl overflow-hidden mb-4">
          {product.imageUrls[selectedImage] ? (
            <img
              src={product.imageUrls[selectedImage]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-8xl">📦</div>
          )}
        </div>
        {product.imageUrls.length > 1 && (
          <div className="flex gap-2">
            {product.imageUrls.map((url, i) => (
              <button
                key={i}
                onClick={() => setSelectedImage(i)}
                className={`w-16 h-16 rounded-lg overflow-hidden border-2 ${
                  selectedImage === i ? 'border-primary-500' : 'border-gray-200'
                }`}
              >
                <img src={url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="space-y-4">
        {product.brand && (
          <p className="text-sm text-gray-400 uppercase tracking-wide">{product.brand}</p>
        )}
        <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>

        {product.categoryName && (
          <span className="text-sm bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
            {product.categoryName}
          </span>
        )}

        <p className="text-3xl font-bold text-primary-600">${product.price.toFixed(2)}</p>

        <div>
          {product.availableQuantity === 0 ? (
            <span className="text-red-500 font-medium">Out of Stock</span>
          ) : product.availableQuantity <= 10 ? (
            <span className="text-amber-600 font-medium">
              Only {product.availableQuantity} left in stock!
            </span>
          ) : (
            <span className="text-green-600 font-medium">In Stock</span>
          )}
        </div>

        {product.description && (
          <p className="text-gray-600 leading-relaxed">{product.description}</p>
        )}

        {/* Quantity + Add to cart */}
        <div className="flex items-center gap-4">
          <div className="flex items-center border rounded-lg">
            <button
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="px-3 py-2 hover:bg-gray-50"
            >
              <MinusIcon className="h-4 w-4" />
            </button>
            <span className="px-4 py-2 font-medium min-w-[2.5rem] text-center">{qty}</span>
            <button
              onClick={() => setQty(Math.min(product.availableQuantity, qty + 1))}
              disabled={qty >= product.availableQuantity}
              className="px-3 py-2 hover:bg-gray-50 disabled:opacity-40"
            >
              <PlusIcon className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={product.availableQuantity === 0}
            className="btn-primary flex items-center gap-2 flex-1 justify-center"
          >
            <ShoppingCartIcon className="h-5 w-5" />
            Add to Cart
          </button>
        </div>

        {/* Attributes */}
        {Object.keys(product.attributes).length > 0 && (
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">Specifications</h3>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {Object.entries(product.attributes).map(([k, v]) => (
                <React.Fragment key={k}>
                  <dt className="text-gray-500">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </React.Fragment>
              ))}
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
