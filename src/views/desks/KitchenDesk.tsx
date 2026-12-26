import { useState } from 'react';
import { NEVER_STOP } from '../../api/client.ts';
import { type OwnOrder, readRestaurant, type Restaurant } from '../../api/market.ts';
import { type NextStatus, setOrderStatus } from '../../api/orders.ts';
import { ActionButton } from '../Workplace.tsx';
import { Problem } from '../Problem.tsx';
import type { DeskProps } from './Desk.tsx';
import { DeskTitle } from './DeskTitle.tsx';
import { MenuEditor } from './MenuEditor.tsx';
import { OrderTicket, SecondButton } from './OrderTicket.tsx';
import { useAction, useOwnOrders, useRepeated } from './use-live.ts';

const TRY_AGAIN_MS = 4_000;

// Enough to see that all went well, with the menu still near.
const MAX_SHOWN_FINISHED = 4;

const LANES: { title: string; statuses: OwnOrder['status'][]; shown?: number }[] = [
  { title: 'New', statuses: ['PLACED'] },
  { title: 'Cooking', statuses: ['ACCEPTED'] },
  { title: 'Ready', statuses: ['READY'] },
  { title: 'On the way', statuses: ['PICKED_UP'] },
  { title: 'Finished', statuses: ['DELIVERED', 'CANCELLED'], shown: MAX_SHOWN_FINISHED },
];

// The orders of one restaurant from left to right, and its menu.
export function KitchenDesk({ account, isActive }: DeskProps) {
  const { orders, hasFailed: ordersFailed, readOrders } = useOwnOrders(account, isActive);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuFailed, setMenuFailed] = useState(false);
  const { problem, run } = useAction();

  useRepeated(
    async (signal) => {
      const answer = await readRestaurant(account.id, signal);
      setMenuFailed(!answer.ok);
      if (answer.ok) setRestaurant(answer.data);
    },
    TRY_AGAIN_MS,
    isActive && restaurant === null,
  );

  const setStatus = (order: OwnOrder, status: NextStatus) =>
    run(() => setOrderStatus(order.id, status, account, NEVER_STOP), readOrders);

  return (
    <div className="py-8 px-page lg:py-11">
      <DeskTitle note={restaurant?.menu.length === 0 ? 'Write your menu below. Customers find you as soon as it has a dish.' : undefined}>
        {restaurant?.name ?? 'Your kitchen'}
      </DeskTitle>
      <div className="mb-4"><Problem>{ordersFailed || menuFailed ? 'Your orders or your menu could not be read. Trying again.' : problem}</Problem></div>
      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
        {LANES.map(({ title, statuses, shown }) => {
          const laneOrders = (orders ?? []).filter(({ status }) => statuses.includes(status)).slice(0, shown);
          return (
            <section key={title}>
              <h2 className="mb-3 text-2xl">{title}</h2>
              <div className="grid gap-4">
                {laneOrders.length === 0 && <p className="text-haze">{orders ? 'Nothing here' : 'Reading the orders'}</p>}
                {laneOrders.map((order) => (
                  <OrderTicket key={order.id} order={order} status={describe(order)}>
                    {order.status === 'PLACED' && <ActionButton label="Accept order" onPress={() => setStatus(order, 'ACCEPTED')} />}
                    {order.status === 'ACCEPTED' && <ActionButton label="Food is ready" onPress={() => setStatus(order, 'READY')} />}
                    {(order.status === 'PLACED' || order.status === 'ACCEPTED') && <SecondButton label="Cancel" onPress={() => setStatus(order, 'CANCELLED')} />}
                  </OrderTicket>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {restaurant && <MenuEditor account={account} menu={restaurant.menu} onSaved={setRestaurant} />}
    </div>
  );
}

function describe({ status, rider_id }: OwnOrder): string {
  switch (status) {
    case 'PLACED':
    case 'ACCEPTED':
      return 'Paid';
    case 'READY':
      return rider_id ? 'The rider is coming' : 'Waiting for a rider';
    case 'PICKED_UP':
      return 'With the rider';
    case 'DELIVERED':
      return 'Delivered';
    case 'CANCELLED':
      return 'Cancelled';
  }
}
