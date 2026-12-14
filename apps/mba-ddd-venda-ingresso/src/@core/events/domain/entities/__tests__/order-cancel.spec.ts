import { CustomerId } from '../customer.entity';
import { EventSpotId } from '../event-spot';
import { Order, OrderStatus } from '../order.entity';
import { OrderCancelled } from '../../events/domain-events/order-cancelled.event';

describe('Order.cancel', () => {
  test('cancels a pending order and registers the spot id', () => {
    const spotId = new EventSpotId();
    const order = new Order({
      customer_id: new CustomerId(),
      amount: 100,
      event_spot_id: spotId,
    });

    order.cancel();

    expect(order.status).toBe(OrderStatus.CANCELLED);
    expect(order.events).toContainEqual(expect.any(OrderCancelled));
    const cancelled = [...order.events].find(
      (event) => event instanceof OrderCancelled,
    ) as OrderCancelled;
    expect(cancelled.event_spot_id.equals(spotId)).toBe(true);
  });

  test('rejects a second cancellation', () => {
    const order = new Order({
      customer_id: new CustomerId(),
      amount: 100,
      event_spot_id: new EventSpotId(),
    });

    order.cancel();
    expect(() => order.cancel()).toThrow('Order already cancelled');
  });
});
