import type { DishDrawing } from '../views/DishArt.tsx';

export type Place = { lat: number; lng: number };
export type Dish = { name: string; note: string; price: number; drawing: DishDrawing };
export type Restaurant = { name: string; menu: Dish[] };
export type City = {
  id: CityId;
  name: string;
  foodStreet: Place; // all restaurants of the city are here, so they share the saved roads
  home: { label: string; place: Place };
  restaurants: Restaurant[];
};
export type CityId = 'jaipur' | 'mysuru' | 'kochi' | 'indore' | 'amritsar' | 'shillong';

// Dispatch asks every online rider within 10 km. Riders of this demo must never be near a big city, where someone
// may be testing the same server: they could get that person's orders. tests/cities.test.ts checks the distances.
// The restaurants are invented. The places are real, so the roads are too.
export const CITIES: City[] = [
  {
    id: 'jaipur',
    name: 'Jaipur',
    foodStreet: { lat: 26.9239, lng: 75.8235 },
    home: { label: 'C-Scheme', place: { lat: 26.9095, lng: 75.8025 } },
    restaurants: [
      {
        name: 'Hawa Rasoi',
        menu: [
          { name: 'Pyaaz kachori', note: 'Crisp, with onion and spice', price: 60, drawing: 'kachori' },
          { name: 'Dal baati churma', note: 'The full Rajasthani plate', price: 240, drawing: 'thali' },
          { name: 'Gatte ki sabzi', note: 'Gram flour dumplings in curd', price: 160, drawing: 'curry' },
          { name: 'Bajra roti', note: 'Two, with ghee and garlic chutney', price: 50, drawing: 'bread' },
          { name: 'Kesar lassi', note: 'Thick, cold, saffron', price: 80, drawing: 'cup' },
        ],
      },
      {
        name: 'Johri Mithai',
        menu: [
          { name: 'Mawa kachori', note: 'Sweet, filled, dipped in syrup', price: 90, drawing: 'kachori' },
          { name: 'Jalebi', note: 'Thin and crisp', price: 70, drawing: 'jalebi' },
          { name: 'Kesar barfi', note: 'Four pieces, saffron milk', price: 140, drawing: 'sweet' },
          { name: 'Besan chakki', note: 'Four pieces, roasted gram', price: 110, drawing: 'sweet' },
          { name: 'Masala chai', note: 'With ginger and cardamom', price: 30, drawing: 'cup' },
        ],
      },
      {
        name: 'Lal Mirch Dhaba',
        menu: [
          { name: 'Laal maas', note: 'Mutton, very hot', price: 340, drawing: 'curry' },
          { name: 'Ker sangri', note: 'Desert beans and berries', price: 190, drawing: 'curry' },
          { name: 'Missi roti', note: 'Two, gram flour and spice', price: 60, drawing: 'bread' },
          { name: 'Jeera rice', note: 'Cumin and ghee', price: 110, drawing: 'rice' },
          { name: 'Dhaba thali', note: 'Dal, sabzi, roti, rice', price: 220, drawing: 'thali' },
        ],
      },
    ],
  },
  {
    id: 'mysuru',
    name: 'Mysuru',
    foodStreet: { lat: 12.3003, lng: 76.6521 },
    home: { label: 'Yadavagiri', place: { lat: 12.3262, lng: 76.6372 } },
    restaurants: [
      {
        name: 'Agrahara Tiffin Room',
        menu: [
          { name: 'Mysore masala dosa', note: 'Red chutney, potato, butter', price: 90, drawing: 'dosa' },
          { name: 'Set dosa', note: 'Three, soft, with sagu', price: 80, drawing: 'appam' },
          { name: 'Bisi bele bath', note: 'Rice, lentils and vegetables', price: 95, drawing: 'rice' },
          { name: 'Mysore pak', note: 'Four pieces, pure ghee', price: 120, drawing: 'sweet' },
          { name: 'Filter coffee', note: 'Strong, in a steel tumbler', price: 40, drawing: 'cup' },
        ],
      },
      {
        name: 'Banana Leaf Mess',
        menu: [
          { name: 'South Indian meals', note: 'Sambar, palya, rice, papad', price: 150, drawing: 'thali' },
          { name: 'Lemon rice', note: 'Peanuts and curry leaves', price: 70, drawing: 'rice' },
          { name: 'Vegetable sagu', note: 'Coconut and green chilli', price: 90, drawing: 'curry' },
          { name: 'Akki roti', note: 'Rice flour, onion, dill', price: 60, drawing: 'bread' },
          { name: 'Buttermilk', note: 'Salted, with ginger', price: 25, drawing: 'cup' },
        ],
      },
      {
        name: 'Chamundi Dosa Corner',
        menu: [
          { name: 'Ghee roast dosa', note: 'Very thin, very crisp', price: 110, drawing: 'dosa' },
          { name: 'Onion rava dosa', note: 'Lacy, with pepper', price: 100, drawing: 'dosa' },
          { name: 'Mangalore buns', note: 'Three, slightly sweet', price: 65, drawing: 'kachori' },
          { name: 'Coconut barfi', note: 'Four pieces', price: 90, drawing: 'sweet' },
          { name: 'Badam milk', note: 'Warm, with almonds', price: 55, drawing: 'cup' },
        ],
      },
    ],
  },
  {
    id: 'kochi',
    name: 'Kochi',
    foodStreet: { lat: 9.9816, lng: 76.2823 },
    home: { label: 'Panampilly Nagar', place: { lat: 9.9591, lng: 76.2963 } },
    restaurants: [
      {
        name: 'Kayal Kitchen',
        menu: [
          { name: 'Meen moilee', note: 'Fish in coconut milk', price: 280, drawing: 'curry' },
          { name: 'Appam, set of three', note: 'Lacy edges, soft middle', price: 75, drawing: 'appam' },
          { name: 'Malabar parotta', note: 'Two, flaky', price: 50, drawing: 'bread' },
          { name: 'Prawn roast', note: 'Dark, with coconut slivers', price: 320, drawing: 'curry' },
          { name: 'Kerala meals', note: 'Red rice, avial, thoran', price: 170, drawing: 'thali' },
        ],
      },
      {
        name: 'Spice Jetty Biryani',
        menu: [
          { name: 'Thalassery biryani', note: 'Chicken, short grain rice', price: 230, drawing: 'rice' },
          { name: 'Vegetable biryani', note: 'Cashews and fried onion', price: 180, drawing: 'rice' },
          { name: 'Chicken varutharachathu', note: 'Roasted coconut gravy', price: 240, drawing: 'curry' },
          { name: 'Wheat parotta', note: 'Two, flaky', price: 55, drawing: 'bread' },
          { name: 'Sulaimani tea', note: 'Black, with lemon', price: 25, drawing: 'cup' },
        ],
      },
      {
        name: 'Monsoon Tea Shop',
        menu: [
          { name: 'Pazham pori', note: 'Banana fritters, three', price: 45, drawing: 'kachori' },
          { name: 'Egg roast with appam', note: 'Two eggs, two appams', price: 120, drawing: 'appam' },
          { name: 'Neyyappam', note: 'Rice and jaggery, three', price: 50, drawing: 'kachori' },
          { name: 'Coconut laddu', note: 'Four pieces', price: 80, drawing: 'sweet' },
          { name: 'Cardamom tea', note: 'Milky and sweet', price: 20, drawing: 'cup' },
        ],
      },
    ],
  },
  {
    id: 'indore',
    name: 'Indore',
    foodStreet: { lat: 22.7181, lng: 75.8546 },
    home: { label: 'Palasia', place: { lat: 22.7241, lng: 75.8839 } },
    restaurants: [
      {
        name: 'Sarafa Nights',
        menu: [
          { name: 'Poha', note: 'With sev and pomegranate', price: 45, drawing: 'rice' },
          { name: 'Jalebi', note: 'Hot, from the big pan', price: 70, drawing: 'jalebi' },
          { name: 'Dal bafla', note: 'Boiled, baked, dipped in ghee', price: 210, drawing: 'thali' },
          { name: 'Khopra patties', note: 'Potato outside, coconut inside', price: 50, drawing: 'kachori' },
          { name: 'Shikanji', note: 'Thick, with dry fruit', price: 80, drawing: 'cup' },
        ],
      },
      {
        name: 'Malwa Thali House',
        menu: [
          { name: 'Malwa thali', note: 'Dal, two sabzis, roti, sweet', price: 230, drawing: 'thali' },
          { name: 'Sev tamatar', note: 'Tomato curry with crisp sev', price: 140, drawing: 'curry' },
          { name: 'Tawa roti', note: 'Four, with ghee', price: 50, drawing: 'bread' },
          { name: 'Masala khichdi', note: 'Rice and lentils, soft', price: 130, drawing: 'rice' },
          { name: 'Chaas', note: 'Buttermilk with cumin', price: 30, drawing: 'cup' },
        ],
      },
      {
        name: 'Rajwada Sweets',
        menu: [
          { name: 'Mawa bati', note: 'Four, soft, in syrup', price: 120, drawing: 'kachori' },
          { name: 'Jaleba', note: 'One, and it is enormous', price: 90, drawing: 'jalebi' },
          { name: 'Kaju katli', note: 'Six thin pieces', price: 180, drawing: 'sweet' },
          { name: 'Moong dal barfi', note: 'Four pieces', price: 130, drawing: 'sweet' },
          { name: 'Kesar milk', note: 'Hot, with pistachio', price: 70, drawing: 'cup' },
        ],
      },
    ],
  },
  {
    id: 'amritsar',
    name: 'Amritsar',
    foodStreet: { lat: 31.6241, lng: 74.8765 },
    home: { label: 'Ranjit Avenue', place: { lat: 31.6495, lng: 74.8627 } },
    restaurants: [
      {
        name: 'Katra Kulcha House',
        menu: [
          { name: 'Amritsari kulcha', note: 'Stuffed, with white butter', price: 110, drawing: 'bread' },
          { name: 'Pindi chole', note: 'Dark, slow cooked', price: 130, drawing: 'curry' },
          { name: 'Paneer kulcha', note: 'Fresh paneer, coriander', price: 140, drawing: 'bread' },
          { name: 'Punjabi thali', note: 'Dal, paneer, kulcha, rice', price: 250, drawing: 'thali' },
          { name: 'Sweet lassi', note: 'A very tall glass', price: 70, drawing: 'cup' },
        ],
      },
      {
        name: 'Tandoor Lane',
        menu: [
          { name: 'Dal makhani', note: 'Black lentils, cooked all night', price: 190, drawing: 'curry' },
          { name: 'Butter chicken', note: 'Smoky, with cream', price: 290, drawing: 'curry' },
          { name: 'Butter naan', note: 'Two, from the tandoor', price: 80, drawing: 'bread' },
          { name: 'Jeera pulao', note: 'Long rice, cumin', price: 120, drawing: 'rice' },
          { name: 'Salted lassi', note: 'With roasted cumin', price: 60, drawing: 'cup' },
        ],
      },
      {
        name: 'Lawrence Road Halwai',
        menu: [
          { name: 'Poori chole', note: 'Four pooris, chickpeas', price: 100, drawing: 'kachori' },
          { name: 'Jalebi', note: 'With a little rabri', price: 80, drawing: 'jalebi' },
          { name: 'Besan barfi', note: 'Four pieces, pure ghee', price: 120, drawing: 'sweet' },
          { name: 'Pinni', note: 'Four, for the winter', price: 140, drawing: 'sweet' },
          { name: 'Hot badam milk', note: 'Almonds and saffron', price: 75, drawing: 'cup' },
        ],
      },
    ],
  },
  {
    id: 'shillong',
    name: 'Shillong',
    foodStreet: { lat: 25.5767, lng: 91.8831 },
    home: { label: 'Laitumkhrah', place: { lat: 25.5683, lng: 91.8986 } },
    restaurants: [
      {
        name: 'Pine Street Kitchen',
        menu: [
          { name: 'Steamed momos', note: 'Eight, with hot chutney', price: 120, drawing: 'momos' },
          { name: 'Jadoh', note: 'Khasi red rice', price: 160, drawing: 'rice' },
          { name: 'Dohneiiong', note: 'Pork with black sesame', price: 240, drawing: 'curry' },
          { name: 'Vegetable momos', note: 'Eight, cabbage and carrot', price: 100, drawing: 'momos' },
          { name: 'Ginger tea', note: 'For the cold evenings', price: 30, drawing: 'cup' },
        ],
      },
      {
        name: 'Cloud Nine Momos',
        menu: [
          { name: 'Chicken momos', note: 'Eight, juicy', price: 140, drawing: 'momos' },
          { name: 'Cheese momos', note: 'Eight, very soft', price: 150, drawing: 'momos' },
          { name: 'Fried momos', note: 'Eight, crisp', price: 150, drawing: 'momos' },
          { name: 'Egg fried rice', note: 'From a very hot pan', price: 130, drawing: 'rice' },
          { name: 'Lemon tea', note: 'Hot, with honey', price: 40, drawing: 'cup' },
        ],
      },
      {
        name: 'Khasi Hearth',
        menu: [
          { name: 'Khasi plate', note: 'Rice, chicken, greens, chutney', price: 230, drawing: 'thali' },
          { name: 'Tungrymbai', note: 'Fermented soya beans', price: 150, drawing: 'curry' },
          { name: 'Pumaloi', note: 'Steamed rice powder', price: 60, drawing: 'appam' },
          { name: 'Putharo', note: 'Rice breads, three', price: 70, drawing: 'bread' },
          { name: 'Smoked tea', note: 'Dark and strong', price: 35, drawing: 'cup' },
        ],
      },
    ],
  },
];

export const RIDER_NAMES = ['Farhan', 'Kavya', 'Deepak', 'Sneha', 'Joseph'];
