import type { Room } from './types';

export type NewRoom = Omit<Room, 'id' | 'staff_notes'>;

interface RoomSpec {
  code: string;
  name: string;
  capacity: number;
  description: string;
}

const FAMILY: RoomSpec[] = [
  { code: 'MAL', name: 'Malefiloane', capacity: 4, description: 'King size bed or twin beds, closed bathroom with a bath and shower' },
  { code: 'TLH', name: 'Tlhakoaneng', capacity: 4, description: 'King size bed or twin beds, closed bathroom with bath and shower' },
  { code: 'PHO', name: 'Phokeng', capacity: 4, description: 'King size bed or twin beds, closed bathroom with bath and shower' },
  { code: 'TLO', name: 'Tloung', capacity: 4, description: 'King size bed or twin beds and bunk beds in an open plan room, closed bathroom with a shower' },
  { code: 'MKH', name: 'Makhoakhoeng', capacity: 4, description: 'King size bed or twin beds and a bunk bed for kids, closed bathroom with a shower' },
];

const STANDARD: RoomSpec[] = [
  { code: 'HOL', name: 'Hololo', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
  { code: 'KHA', name: 'Khatleng', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
  { code: 'KHO', name: 'Kholokoe', capacity: 2, description: 'King size bed or twin beds, closed bathroom with shower' },
  { code: 'KOE', name: 'Koeneng', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
  { code: 'TAU', name: 'Taung', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
  { code: 'QAL', name: 'Qalo', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
  { code: 'TKG', name: 'Tlokoeng', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
  { code: 'NQE', name: 'Nqoe', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
  { code: 'NGJ', name: 'Ngoajane', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
  { code: 'KHU', name: 'Khukhune', capacity: 2, description: 'King size bed or twin beds, closed with a shower' },
  { code: 'TEB', name: 'Tebeleng', capacity: 2, description: 'King size bed or twin beds, closed bathroom with a shower' },
];

const SPECS = [...FAMILY, ...STANDARD];

/** Real lodge inventory: 16 rooms, 42 beds total. IDs are assigned by the database. */
export const DEFAULT_ROOMS: NewRoom[] = SPECS.map((spec, i) => ({
  ...spec,
  sort_order: i < FAMILY.length ? 100 + i : 200 + (i - FAMILY.length),
}));
