export type CalendarEventType = 'TRIP' | 'MAINTENANCE' | 'BLOCK' | 'OTHER';

export type CalendarEvent = {
  id: string;
  type: CalendarEventType;
  startAt: string;
  endAt: string;
  truckId?: string | null;
  driverId?: string | null;
  tripId?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateCalendarEventRequest = {
  type: CalendarEventType;
  startAt: string;
  endAt: string;
  truckId?: string;
  driverId?: string;
  tripId?: string;
  notes?: string;
};

export type UpdateCalendarEventRequest = Partial<CreateCalendarEventRequest>;

