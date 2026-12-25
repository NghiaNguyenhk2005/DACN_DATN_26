// Giờ Việt Nam (UTC+7, không có giờ mùa hè). Giờ chốt đơn và khung giờ giao tính theo giờ này.
const VN_OFFSET_MS = 7 * 3600 * 1000;

export interface VnClock {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
}

export function vnClock(at: Date): VnClock {
  const iso = new Date(at.getTime() + VN_OFFSET_MS).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** Thời điểm ứng với ngày YYYY-MM-DD và giờ HH:MM ở Việt Nam. */
export function vnInstant(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+07:00`);
}

/** Cộng số ngày làm việc (thứ Hai đến thứ Sáu, chưa trừ ngày lễ), giữ nguyên giờ. */
export function addWorkingDays(at: Date, days: number): Date {
  const { date, time } = vnClock(at);
  let day = date;
  for (let left = days; left > 0;) {
    day = addDays(day, 1);
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
    if (weekday !== 0 && weekday !== 6) left--;
  }
  return vnInstant(day, time);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
