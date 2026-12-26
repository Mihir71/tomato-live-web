import { useState } from 'react';
import { listRestaurants, type OwnOrder, type Restaurant } from '../../api/market.ts';
import { Problem } from '../Problem.tsx';
import type { DeskProps } from './Desk.tsx';
import { DeskTitle } from './DeskTitle.tsx';
import { FollowOrder } from './FollowOrder.tsx';
import { OrderForm } from './OrderForm.tsx';
import { OrderTicket, SecondButton } from './OrderTicket.tsx';
import { useLive, useOwnOrders } from './use-live.ts';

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
  const [chosen, setChosen] = useState<Restaurant | null>(null);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const { orders, hasFailed: ordersFailed, readOrders } = useOwnOrders(account, isActive);
  const { data, hasFailed: restaurantsFailed } = useLive(listRestaurants, READ_RESTAURANTS_EVERY_MS, isActive && !chosen);
  const restaurants = data?.restaurants ?? null;

  const openOrder = orders?.find(({ id }) => id === openOrderId);
  if (openOrder) {
    return (
      <FollowOrder
        account={account}
        order={openOrder}
        hasFailed={ordersFailed}
        isActive={isActive}
        onChanged={readOrders}
        onLeave={() => setOpenOrderId(null)}
      />
    );
  }

  if (chosen) {
    const showOrder = async (orderId: string) => {
      await readOrders();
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
        <Problem>{restaurantsFailed && 'The menus could not be read. Trying again.'}</Problem>
        {restaurants === null && !restaurantsFailed && <p className="text-haze">Reading the menus</p>}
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
        <Problem>{ordersFailed && 'Your orders could not be read. Trying again.'}</Problem>
        {orders?.length === 0 && <p className="text-haze">Nothing ordered yet.</p>}
        <div className="grid gap-4">
          {orders?.map((order) => (
            <OrderTicket key={order.id} order={order} status={order.status === 'PLACED' && !order.paid ? 'Not paid yet' : STATUS_WORDS[order.status]}>
              <SecondButton label="Open" onPress={() => setOpenOrderId(order.id)} />
            </OrderTicket>
          ))}
        </div>
      </section>
    </div>
  );
}
