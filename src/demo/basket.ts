import type { City } from './cities.ts';

export type BasketItem = { name: string; price: number; quantity: number };

// `quantities` holds one number for each dish of the menu.
export function basketItems(city: City, quantities: number[]): BasketItem[] {
  return city.menu
    .map(({ name, price }, index) => ({ name, price, quantity: quantities[index] ?? 0 }))
    .filter(({ quantity }) => quantity > 0);
}

export function basketTotal(items: BasketItem[]): number {
  return items.reduce((total, { price, quantity }) => total + price * quantity, 0);
}
