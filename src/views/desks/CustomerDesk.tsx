import { useState } from 'react';
import { NEVER_STOP } from '../../api/client.ts';
import { listRestaurants, type OwnOrder, type Restaurant } from '../../api/market.ts';
import { type DeskProps, DeskTitle } from './Desk.tsx';
import { FollowOrder } from './FollowOrder.tsx';
import { OrderForm } from './OrderForm.tsx';
import { OrderTicket, SecondButton } from './OrderTicket.tsx';
import { useOwnOrders, useRepeated, useRestaurantsOf } from './use-live.ts';

const READ_RESTAURANTS_EVERY_MS = 30_000;

const STATUS_WORDS: Record<OwnOrder['status'], string> = {
  PLACED: 'Waiting for the kitchen',
  ACCEPTED: 'Cooking',
  READY: 'Ready',
  PICKED_UP: 'On the way',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

// Choose a restaurant, order from its menu, and follow the order.
export function CustomerDesk({ account, isActive }: DeskProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [chosen, setChosen] = useState<Restaurant | null>(null);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const isListVisible = !chosen && !openOrderId;
  const { orders, readOrders } = useOwnOrders(account, isActive && isListVisible);
  const restaurantsOfOrders = useRestaurantsOf(orders);

  useRepeated(
    async (signal) => {
      const answer = await listRestaurants(signal);
      if (answer.ok) setRestaurants(answer.data.restaurants);
    },
    READ_RESTAURANTS_EVERY_MS,
    isActive && isListVisible,
  );

  const openOrder = orders?.find(({ id }) => id === openOrderId);
  const openRestaurant = openOrder && restaurantsOfOrders.get(openOrder.restaurant_id);
  if (openOrder && openRestaurant) {
    return (
      <FollowOrder
        account={account}
        order={openOrder}
        restaurant={openRestaurant}
        isActive={isActive}
        onPaid={() => readOrders(NEVER_STOP)}
        onLeave={() => setOpenOrderId(null)}
      />
    );
  }

  if (chosen) {
    const showOrder = async (orderId: string) => {
      await readOrders(NEVER_STOP);
      setOpenOrderId(orderId);
      setChosen(null);
    };
    return <OrderForm account={account} restaurant={chosen} onOrdered={showOrder} onLeave={() => setChosen(null)} />;
  }

  return (
    <div className="grid gap-10 py-8 px-page lg:grid-cols-[1.5fr_1fr] lg:py-11">
      <section>
        <DeskTitle note="These kitchens signed up here. To see every side of an order, open this page in more tabs and log in as the kitchen and as the rider.">
          Where do you want to eat?
        </DeskTitle>
        {restaurants === null && <p className="text-haze">Reading the menus</p>}
        {restaurants?.length === 0 && <p className="text-lg">No kitchen has a menu yet.</p>}
        <ul className="grid gap-4 sm:grid-cols-2">
          {restaurants?.map((restaurant) => (
            <li key={restaurant.id}>
              <button type="button" className="grid h-full w-full content-start rounded-3xl bg-white p-6 text-left text-ink hover:bg-blush" onClick={() => setChosen(restaurant)}>
                <b className="font-title text-2xl/7">{restaurant.name}</b>
                <span className="mt-2 text-quiet">{restaurant.menu.map(({ name }) => name).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-6 text-2xl">Your orders</h2>
        {orders?.length === 0 && <p className="text-haze">Nothing ordered yet.</p>}
        <div className="grid gap-4">
          {orders?.map((order) => (
            <OrderTicket key={order.id} order={order} status={STATUS_WORDS[order.status]}>
              <SecondButton label="Open" onPress={() => setOpenOrderId(order.id)} />
            </OrderTicket>
          ))}
        </div>
      </section>
    </div>
  );
}
