import type { Locale } from "./i18n"

/**
 * The four rooms of "Shop the room", and where each device stands in its photograph.
 *
 * Devices only: the module shows the hardware (the standalone tower, the plug-in unit and the
 * wall-mounted lift diffuser), not the oils or sprays that go inside them — those live in the
 * cards and the shelf strip one click away.
 *
 * Coordinates are percentages of the 16:9 scene box:
 *   x, y  — where the device's base sits (y is the surface it stands on)
 *   h     — its height as a percentage of the scene height; width follows from the cut-out's
 *           own proportions, so a 1.2 m tower stays thin and the plug-in stays small
 * Order matters: back to front, so a nearer device overlaps a farther one.
 */

export type RoomDevice = {
  handle: string
  x: number
  y: number
  h: number
}

export type ShopRoomDef = {
  key: string
  img: string
  en: { name: string; sub: string }
  ar: { name: string; sub: string }
  devices: RoomDevice[]
}

const TOWER = "standalone-big-diffuser-bundle-free-2-aroma-oils"
const PLUG = "automatic-plug-in-aroma-diffuser"
const WALL = "wall-mounted-lift-diffuser-elevator-scent-system"

export const SHOP_ROOMS: ShopRoomDef[] = [
  {
    key: "living",
    img: "/rooms/room-1.jpg",
    en: { name: "Living Room", sub: "A welcome worthy of your guests, and a scent that lingers in memory" },
    ar: { name: "غرفة المعيشة", sub: "استقبال يليق بضيوفك، وعطر يبقى في الذاكرة" },
    devices: [
      { handle: WALL, x: 93.5, y: 68, h: 10 }, // on the console table at the far right
      { handle: PLUG, x: 43.5, y: 74.2, h: 8 }, // on the coffee table
      { handle: TOWER, x: 74, y: 94, h: 22 }, // on the floor in front of the right sofa
    ],
  },
  {
    key: "bedroom",
    img: "/rooms/room-2.jpg",
    en: { name: "Bedroom", sub: "Calm that eases you into deeper sleep" },
    ar: { name: "غرفة النوم", sub: "هدوء يمهّد لنوم أعمق" },
    devices: [
      { handle: WALL, x: 54.7, y: 49.5, h: 10 }, // on the joinery shelf
      { handle: PLUG, x: 15.8, y: 73, h: 8 }, // on the nightstand
      { handle: TOWER, x: 90, y: 90, h: 24 }, // on the floor by the armchair
    ],
  },
  {
    key: "hotel",
    img: "/rooms/room-3.jpg",
    en: { name: "Hotel Lobby", sub: "A first impression worthy of luxury" },
    ar: { name: "بهو الفندق", sub: "انطباع أول يليق بالفخامة" },
    devices: [
      { handle: WALL, x: 19.5, y: 41, h: 10 }, // on the reception counter
      { handle: PLUG, x: 80.7, y: 56.9, h: 8 }, // on the lounge table
      { handle: TOWER, x: 39, y: 87, h: 26 }, // freestanding on the lobby floor
    ],
  },
  {
    key: "office",
    img: "/rooms/room-4.jpg",
    en: { name: "Office", sub: "Clearer focus… and a presence worthy of success" },
    ar: { name: "المكتب", sub: "تركيز أصفى… وحضور يليق بالنجاح" },
    devices: [
      { handle: WALL, x: 60, y: 62, h: 10 }, // on the bookcase shelf
      { handle: PLUG, x: 41, y: 71, h: 8 }, // on the desk
      { handle: TOWER, x: 10.5, y: 94, h: 24 }, // on the floor beside the left bookcase
    ],
  },
]

/** Room copy in the active language. */
export const roomCopy = (def: ShopRoomDef, locale: Locale) => def[locale]

/** Every device handle used by the module — the home page fetches exactly these. */
export const shopDeviceHandles = [...new Set(SHOP_ROOMS.flatMap((r) => r.devices.map((d) => d.handle)))]
