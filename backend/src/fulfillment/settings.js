export const defaultWeeklyHours = [1, 2, 3, 4, 5].map((day) => ({ day, opensAt: '11:00', closesAt: '15:00' }));

export const defaultPickupSettings = {
  isPaused: false,
  leadMinutes: 30,
  capacity: 8,
  weeklyHours: defaultWeeklyHours,
  closedDates: [],
};
