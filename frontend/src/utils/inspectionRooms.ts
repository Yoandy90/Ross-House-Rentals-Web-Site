/**
 * Inspection checklist in the API's canonical shape, shared with the admin
 * website: { [roomName]: { items: { [itemName]: { condition, notes } } } },
 * with room and item names from GET /admin/inspections/{id} (`rooms`, `items`).
 * Screens work with a list, so convert at the edges.
 */
export type Condition = 'good' | 'fair' | 'poor' | 'damaged';

export interface ChecklistItem {
  name: string;
  condition: Condition;
  notes: string;
}

export interface ChecklistRoom {
  room_name: string;
  items: ChecklistItem[];
}

export type ApiRooms = Record<string, { items?: Record<string, { condition?: string; notes?: string }> }>;

const VALID: Condition[] = ['good', 'fair', 'poor', 'damaged'];

export function roomsFromApi(rooms: unknown, roomNames: string[] = [], itemNames: string[] = []): ChecklistRoom[] {
  const data: ApiRooms = rooms && typeof rooms === 'object' && !Array.isArray(rooms) ? (rooms as ApiRooms) : {};
  const names = roomNames.length ? roomNames : Object.keys(data);
  return names.map(room => {
    const saved = data[room]?.items || {};
    const items = itemNames.length ? itemNames : Object.keys(saved);
    return {
      room_name: room,
      items: items.map(item => {
        const s = saved[item] || {};
        const condition = VALID.includes(s.condition as Condition) ? (s.condition as Condition) : 'good';
        return { name: item, condition, notes: s.notes || '' };
      }),
    };
  });
}

export function roomsToApi(rooms: ChecklistRoom[]): ApiRooms {
  const out: ApiRooms = {};
  for (const room of rooms) {
    const items: Record<string, { condition: string; notes: string }> = {};
    for (const item of room.items) items[item.name] = { condition: item.condition, notes: item.notes || '' };
    out[room.room_name] = { items };
  }
  return out;
}
