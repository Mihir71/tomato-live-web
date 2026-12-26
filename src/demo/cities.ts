import type { DishDrawing } from '../views/DishArt.tsx';

export type Place = { lat: number; lng: number };
export type Dish = { name: string; note: string; price: number; drawing: DishDrawing };
export type City = {
  id: CityId;
  name: string;
  restaurant: { name: string; place: Place };
  home: { label: string; place: Place };
  menu: Dish[];
};
export type CityId = 'jaipur' | 'mysuru' | 'kochi' | 'indore' | 'amritsar' | 'shillong';

// Dispatch asks every online rider within 10 km. Riders of this demo must never be near a big city, where someone
// may be testing the same server: they could get that person's orders. tests/cities.test.ts checks the distances.
// The restaurants are invented. The places are real, so the roads are too.
export const CITIES: City[] = [
  {
    id: 'jaipur',
    name: 'Jaipur',
    restaurant: { name: 'Hawa Rasoi', place: { lat: 26.9239, lng: 75.8235 } },
    home: { label: 'C-Scheme', place: { lat: 26.9095, lng: 75.8025 } },
    menu: [
      { name: 'Pyaaz kachori', note: 'Crisp, with onion and spice', price: 60, drawing: 'kachori' },
      { name: 'Dal baati churma', note: 'The full Rajasthani plate', price: 240, drawing: 'thali' },
      { name: 'Kesar lassi', note: 'Thick, cold, saffron', price: 80, drawing: 'cup' },
    ],
  },
  {
    id: 'mysuru',
    name: 'Mysuru',
    restaurant: { name: 'Agrahara Tiffin Room', place: { lat: 12.3003, lng: 76.6521 } },
    home: { label: 'Yadavagiri', place: { lat: 12.3262, lng: 76.6372 } },
    menu: [
      { name: 'Mysore masala dosa', note: 'Red chutney, potato, butter', price: 90, drawing: 'dosa' },
      { name: 'Mysore pak', note: 'Four pieces, pure ghee', price: 120, drawing: 'sweet' },
      { name: 'Filter coffee', note: 'Strong, in a steel tumbler', price: 40, drawing: 'cup' },
    ],
  },
  {
    id: 'kochi',
    name: 'Kochi',
    restaurant: { name: 'Kayal Kitchen', place: { lat: 9.9816, lng: 76.2823 } },
    home: { label: 'Panampilly Nagar', place: { lat: 9.9591, lng: 76.2963 } },
    menu: [
      { name: 'Meen moilee', note: 'Fish in coconut milk', price: 280, drawing: 'curry' },
      { name: 'Appam, set of three', note: 'Lacy edges, soft middle', price: 75, drawing: 'appam' },
      { name: 'Malabar parotta', note: 'Two, flaky', price: 50, drawing: 'bread' },
    ],
  },
  {
    id: 'indore',
    name: 'Indore',
    restaurant: { name: 'Sarafa Nights', place: { lat: 22.7181, lng: 75.8546 } },
    home: { label: 'Palasia', place: { lat: 22.7241, lng: 75.8839 } },
    menu: [
      { name: 'Poha', note: 'With sev and pomegranate', price: 45, drawing: 'rice' },
      { name: 'Jalebi', note: 'Hot, from the big pan', price: 70, drawing: 'jalebi' },
      { name: 'Dal bafla', note: 'Boiled, baked, dipped in ghee', price: 210, drawing: 'thali' },
    ],
  },
  {
    id: 'amritsar',
    name: 'Amritsar',
    restaurant: { name: 'Katra Kulcha House', place: { lat: 31.6241, lng: 74.8765 } },
    home: { label: 'Ranjit Avenue', place: { lat: 31.6495, lng: 74.8627 } },
    menu: [
      { name: 'Amritsari kulcha', note: 'Stuffed, with white butter', price: 110, drawing: 'bread' },
      { name: 'Pindi chole', note: 'Dark, slow cooked', price: 130, drawing: 'curry' },
      { name: 'Sweet lassi', note: 'A very tall glass', price: 70, drawing: 'cup' },
    ],
  },
  {
    id: 'shillong',
    name: 'Shillong',
    restaurant: { name: 'Pine Street Kitchen', place: { lat: 25.5767, lng: 91.8831 } },
    home: { label: 'Laitumkhrah', place: { lat: 25.5683, lng: 91.8986 } },
    menu: [
      { name: 'Steamed momos', note: 'Eight, with hot chutney', price: 120, drawing: 'momos' },
      { name: 'Jadoh', note: 'Khasi red rice', price: 160, drawing: 'rice' },
      { name: 'Ginger tea', note: 'For the cold evenings', price: 30, drawing: 'cup' },
    ],
  },
];

export const RIDER_NAMES = ['Farhan', 'Lakshmi', 'Deepak', 'Rukmini', 'Joseph'];
