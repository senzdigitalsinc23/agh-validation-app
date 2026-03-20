export function getMonthName(monthNumber: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[monthNumber - 1];
}

export function getCurrentMonth(): string {
  return new Date().toLocaleString('default', { month: 'long' });
}

export function getCurrentYear(): number {
  return new Date().getFullYear();
}

export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
