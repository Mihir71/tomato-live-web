import type { OrderDemo, OrderDemoState } from '../demo/order-demo.ts';
import { ActionButton, Workplace } from './Workplace.tsx';

export function KitchenTicket({ demo, state, isOpen }: { demo: OrderDemo; state: OrderDemoState; isOpen: boolean }) {
  const { orderId, nextAction, update } = state;
  return (
    <Workplace title="Kitchen" isOpen={isOpen}>
      <div className="torn-edge flex min-h-80 grow flex-col justify-between gap-4 bg-white p-6 pb-10 text-ink">
        {orderId && update ? (
          <>
            <p className="flex justify-between border-b-2 border-dashed border-haze pb-3 font-bold">
              Order {orderId.slice(-4).toUpperCase()} <span className="text-leaf">Paid</span>
            </p>
            <ul className="mb-auto text-xl font-semibold">
              {demo.items.map(({ name, quantity }) => (
                <li key={name}>
                  <b className="inline-block min-w-6 text-tomato">{quantity}</b> {name}
                </li>
              ))}
            </ul>
            {nextAction === 'accept_order' && <ActionButton label="Accept order" onPress={() => demo.press('accept_order')} />}
            {nextAction === 'food_ready' && <ActionButton label="Food is ready" onPress={() => demo.press('food_ready')} />}
            {nextAction !== 'accept_order' && nextAction !== 'food_ready' && (
              <p className="font-semibold text-quiet">{describeTicket(update.status, state.riderIndex !== null)}</p>
            )}
          </>
        ) : (
          <p className="font-semibold text-quiet">No orders yet</p>
        )}
      </div>
    </Workplace>
  );
}

function describeTicket(status: string, hasRider: boolean): string {
  if (status === 'READY') return hasRider ? 'Packed. The rider is coming' : 'Packed. Waiting for a rider';
  if (status === 'PICKED_UP') return 'Handed to the rider';
  if (status === 'DELIVERED') return 'Done';
  return 'One moment';
}
