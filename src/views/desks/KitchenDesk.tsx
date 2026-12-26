import { useState } from 'react';
import { NEVER_STOP } from '../../api/client.ts';
import { cancelOrder, type OwnOrder, readRestaurant, type Restaurant } from '../../api/market.ts';
import { setOrderStatus } from '../../api/orders.ts';
import { ActionButton } from '../Workplace.tsx';
import { type DeskProps, DeskTitle, Problem } from './Desk.tsx';
import { MenuEditor } from './MenuEditor.tsx';
import { OrderTicket, SecondButton } from './OrderTicket.tsx';
import { useOwnOrders, useRepeated } from './use-live.ts';

const READ_AGAIN_MS = 60_000;

const LANES: { title: string; statuses: OwnOrder['status'][]; shown: number }[] = [
  { title: 'New', statuses: ['PLACED'], shown: 50 },
  { title: 'Cooking', statuses: ['ACCEPTED'], shown: 50 },
  { title: 'Ready', statuses: ['READY'], shown: 50 },
  { title: 'Gone', statuses: ['PICKED_UP', 'DELIVERED', 'CANCELLED'], shown: 4 },
];

// The orders of one restaurant from left to right, and its menu.
export function KitchenDesk({ account, isActive }: DeskProps) {
  const { orders, readOrders } = useOwnOrders(account, isActive);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useRepeated(
    async (signal) => {
      const answer = await readRestaurant(account.id, signal);
      if (answer.ok) setRestaurant(answer.data);
    },
    READ_AGAIN_MS,
    isActive && restaurant === null,
  );

  const finish = async (answer: { ok: true } | { ok: false; message: string }) => {
    setProblem(answer.ok ? null : `${answer.message}.`);
    await readOrders(NEVER_STOP);
  };
  const setStatus = async (order: OwnOrder, status: 'ACCEPTED' | 'READY') =>
    finish(await setOrderStatus(order.id, status, account, NEVER_STOP));
  const cancel = async (order: OwnOrder) => finish(await cancelOrder(account, order.id));

  return (
    <div className="py-8 px-page lg:py-11">
      <DeskTitle note={restaurant?.menu.length === 0 ? 'Write your menu below. Customers find you as soon as it has a dish.' : undefined}>
        {restaurant?.name ?? 'Your kitchen'}
      </DeskTitle>
      <Problem>{problem}</Problem>
      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
        {LANES.map(({ title, statuses, shown }) => {
          const laneOrders = (orders ?? []).filter(({ status }) => statuses.includes(status)).slice(0, shown);
          return (
            <section key={title}>
              <h2 className="mb-3 text-2xl">{title}</h2>
              <div className="grid gap-4">
                {laneOrders.length === 0 && <p className="text-haze">Nothing here</p>}
                {laneOrders.map((order) => (
                  <OrderTicket key={order.id} order={order} status={describe(order)}>
                    {order.status === 'PLACED' && order.paid && <ActionButton label="Accept order" onPress={() => setStatus(order, 'ACCEPTED')} />}
                    {order.status === 'ACCEPTED' && <ActionButton label="Food is ready" onPress={() => setStatus(order, 'READY')} />}
                    {(order.status === 'PLACED' || order.status === 'ACCEPTED') && <SecondButton label="Cancel" onPress={() => cancel(order)} />}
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

function describe({ status, paid, rider_id }: OwnOrder): string {
  switch (status) {
    case 'PLACED':
      return paid ? 'Paid' : 'Not paid yet';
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
