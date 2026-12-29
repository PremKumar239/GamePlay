import { createContext, useContext, useEffect, useState, type Dispatch, type SetStateAction, type ReactNode } from 'react';
import { loadPlacedOrder, savePlacedOrder, type PlacedOrder } from '@/lib/store';

type ShoppingState = {
  cart: Record<number, number>; setCart: Dispatch<SetStateAction<Record<number, number>>>;
  favorites: number[]; setFavorites: Dispatch<SetStateAction<number[]>>;
  wishOnly: boolean; setWishOnly: Dispatch<SetStateAction<boolean>>;
  lastOrder: PlacedOrder | null; setLastOrder: Dispatch<SetStateAction<PlacedOrder | null>>;
  orderReady: boolean;
};
const ShoppingContext = createContext<ShoppingState | null>(null);
export function ShoppingProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Record<number, number>>({});
  const [favorites, setFavorites] = useState<number[]>([]);
  const [wishOnly, setWishOnly] = useState(false);
  const [lastOrder, setLastOrder] = useState<PlacedOrder | null>(null);
  const [orderReady, setOrderReady] = useState(false);
  useEffect(() => {
    const stored = loadPlacedOrder();
    if (stored) setLastOrder(current => current ?? stored);
    setOrderReady(true);
  }, []);
  useEffect(() => {
    if (lastOrder) savePlacedOrder(lastOrder);
  }, [lastOrder]);
  return <ShoppingContext.Provider value={{ cart, setCart, favorites, setFavorites, wishOnly, setWishOnly, lastOrder, setLastOrder, orderReady }}>{children}</ShoppingContext.Provider>;
}
export function useShopping() {
  const value = useContext(ShoppingContext);
  if (!value) throw new Error('ShoppingProvider is required');
  return value;
}
