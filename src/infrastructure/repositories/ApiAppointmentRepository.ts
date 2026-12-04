import { addDays, format } from "date-fns";
import { apiClient } from "../../core/api/client";
import type { IAppointmentRepository } from "../../domain/repositories/IAppointmentRepository";
import type { Appointment } from "../../domain/models/Appointment";

interface AvailabilityResponse {
  success: boolean;
  data?: {
    date: string;
    availableSlots: string[];
  };
}

const DAY_START_MINUTES = 8 * 60; // 08:00
const DAY_END_MINUTES = 23 * 60; // 23:00
const SLOT_STEP_MINUTES = 10;
const DEFAULT_DURATION_MINUTES = 40;

function parseTimeToMinutes(hhmm: string): number | null {
  const [hoursStr, minutesStr] = hhmm.split(":");
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

function buildDateAtMinutes(baseDay: Date, totalMinutes: number): Date {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return new Date(
    baseDay.getFullYear(),
    baseDay.getMonth(),
    baseDay.getDate(),
    hours,
    minutes,
    0,
    0
  );
}

/**
 * Deriva bloques ocupados (complemento de `availableSlots`) en el rango 08:00-23:00.
 * Cada slot disponible `t` garantiza disponibilidad en `[t, t + durationMinutes)`.
 */
function buildOccupiedBlocksForDay(
  day: Date,
  dateKey: string,
  availableSlots: string[],
  durationMinutes: number
): Appointment[] {
  const freeBuckets = new Set<number>();

  for (const slot of availableSlots) {
    const startMin = parseTimeToMinutes(slot);
    if (startMin === null) continue;
    for (
      let m = startMin;
      m < startMin + durationMinutes && m < DAY_END_MINUTES;
      m += SLOT_STEP_MINUTES
    ) {
      if (m >= DAY_START_MINUTES) {
        freeBuckets.add(m);
      }
    }
  }

  const occupied: Appointment[] = [];
  let blockStart: number | null = null;

  for (
    let m = DAY_START_MINUTES;
    m < DAY_END_MINUTES;
    m += SLOT_STEP_MINUTES
  ) {
    const isFree = freeBuckets.has(m);
    if (!isFree && blockStart === null) {
      blockStart = m;
    } else if (isFree && blockStart !== null) {
      occupied.push({
        id: `${dateKey}-${blockStart}-${m}`,
        start: buildDateAtMinutes(day, blockStart),
        end: buildDateAtMinutes(day, m),
        status: "occupied",
      });
      blockStart = null;
    }
  }

  if (blockStart !== null) {
    occupied.push({
      id: `${dateKey}-${blockStart}-${DAY_END_MINUTES}`,
      start: buildDateAtMinutes(day, blockStart),
      end: buildDateAtMinutes(day, DAY_END_MINUTES),
      status: "occupied",
    });
  }

  return occupied;
}

export class ApiAppointmentRepository implements IAppointmentRepository {
  private readonly durationMinutes: number;

  constructor(durationMinutes = DEFAULT_DURATION_MINUTES) {
    this.durationMinutes = durationMinutes;
  }

  async getAppointmentsByDateRange(
    startDate: Date,
    endDate: Date
  ): Promise<Appointment[]> {
    const days: Date[] = [];
    let cursor = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate()
    );
    const limit = new Date(
      endDate.getFullYear(),
      endDate.getMonth(),
      endDate.getDate()
    );

    while (cursor < limit && days.length < 14) {
      days.push(cursor);
      cursor = addDays(cursor, 1);
    }

    const dailyResults = await Promise.all(
      days.map(async (day) => {
        const dateKey = format(day, "yyyy-MM-dd");
        try {
          const response = await apiClient.get<AvailabilityResponse>(
            "/appointments/availability",
            {
              date: dateKey,
              durationMinutes: String(this.durationMinutes),
            }
          );

          if (!response.success || !response.data) {
            return [];
          }

          return buildOccupiedBlocksForDay(
            day,
            dateKey,
            response.data.availableSlots ?? [],
            this.durationMinutes
          );
        } catch (error) {
          console.error(
            `❌ Error fetching availability for ${dateKey}:`,
            error
          );
          return [];
        }
      })
    );

    return dailyResults.flat();
  }
}
