export const orderStatusSteps = [
  { key: 'received', label: 'Received', message: 'Order received' },
  { key: 'preparing', label: 'Preparing', message: 'Preparing your order' },
  { key: 'ready', label: 'Ready', message: 'Ready for pickup' },
  { key: 'collected', label: 'Collected', message: 'Order collected' },
];

export const orderStatusLabels = {
  ...Object.fromEntries(orderStatusSteps.map(({ key, label }) => [key, label])),
  cancelled: 'Cancelled',
};
