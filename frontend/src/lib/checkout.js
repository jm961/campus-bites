export const MAX_ORDER_NOTE_LENGTH = 280;

export function checkoutExtras(value) {
  return {
    ...(typeof value?.note === 'string' && value.note.length <= MAX_ORDER_NOTE_LENGTH && value.note ? { note: value.note } : {}),
    ...(value?.paymentMethod === 'meal_swipe' ? { paymentMethod: 'meal_swipe' } : {}),
  };
}
