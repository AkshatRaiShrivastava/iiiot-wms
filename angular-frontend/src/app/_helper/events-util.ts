export interface EventInput {
  id?: string;
  title?: string;
  start?: string | number | Date;
  end?: string | number | Date;
  [key: string]: any;
}

let eventGuid = 0;
const TODAY_STR = new Date().toISOString().replace(/T.*$/, ''); // YYYY-MM-DD of today

var endDate = new Date(new Date().valueOf()).setDate(new Date().getDate() + 2);
export const INITIAL_EVENTS: EventInput[] = [
  {
    id: createEventId(),
    title: 'All-day event',
    start: TODAY_STR,
    end: endDate,
  },
  {
    id: createEventId(),
    title: 'Timed event',
    start: TODAY_STR + 'T12:00:00'
  },
  {
    id: createEventId(),
    title: 'Timed event 2',
    start: TODAY_STR + 'T12:00:00'
  }
];

export function createEventId() {
  return String(eventGuid++);
}