// What people are doing with their hands and heads (street crowd, train passengers, walkers):
// one code per person, turned by render/humans.ts into an upper-body clip played over the walk,
// the stand or the seat (people_more.json, tools/asset-pipeline/humans/use.mjs), and by
// render/carried.ts into the thing in their hands.

export const ACT = {
  none: 0,
  /** Reading a phone held in one hand (walking). */
  text1: 1,
  /** Reading a phone in both hands (standing, seated). */
  text: 2,
  /** On the phone, at the ear. */
  call: 3,
  /** A takeaway coffee. */
  coffee: 4,
  /** Under an umbrella (rain). */
  umbrella: 5,
  /** Talking, a hand making the point. */
  talk: 6,
  /** A hand on a train's strap. */
  strap: 7,
  /** A hand round a train's pole. */
  pole: 8,
  /** Dozing (seated). */
  doze: 9,
  /** Reading a book. */
  read: 10,
  /** Hitching a shoulder bag's strap. */
  bag: 11,
  /** Smoking. */
  smoke: 12,
  /** Grabbing hold of someone (citizens stepping in). */
  grab: 13,
  /** Pinning someone down. */
  press: 14,
  /** Covering up against blows. */
  guard: 15,
  /** Carrying a parcel (couriers). */
  box: 16,
  /** Thumbs under backpack straps (students). */
  packs: 17,
  /** Taking a photo (the phone held up). */
  photo: 18,
  /** A shopping bag swinging from the hand (the arm swings free). */
  shopping: 19,
  /** Earphones in, hands free. */
  buds: 20,
  /** Applauding (listeners round a street singer). */
  clap: 21,
  /** Hands in the pockets (cold days, waiting). */
  pockets: 22,
  /** Arms folded. */
  fold: 23,
  /** Hands behind the back (the old, looking at something). */
  behind: 24,
  /** Forearms on a railing. */
  lean: 25,
  /** Pushing a bicycle (sim/streetlife.ts `pushed`: the bicycle at the left side). */
  push: 26,
  /** Rolling a suitcase along on its four wheels (render/extras.ts: the case under the left hand). */
  roll: 27,
} as const;
export type ActCode = (typeof ACT)[keyof typeof ACT];

/** Upper-body clip per act (null: the walk's own arms). */
export const ACT_CLIP: (string | null)[] = [null, 'text1', 'text', 'call', 'carry', 'umb', 'talk', 'strap', 'pole', 'doze', 'read', 'bag', 'smoke', 'grab', 'press', 'guard', 'box', 'packs', 'phone', null, null, 'clap', 'pockets', 'fold', 'behind', 'lean', 'push', 'push'];

/** Thing in the hands per act (render/carried.ts). */
export type Prop = 'phone' | 'phone1' | 'ear' | 'cup' | 'umb' | 'book' | 'cig' | 'box' | 'bag' | 'buds' | 'pack' | 'mic' | null;
export const ACT_PROP: Prop[] = [null, 'phone1', 'phone', 'ear', 'cup', 'umb', null, null, null, null, 'book', null, 'cig', null, null, null, 'box', 'pack', 'phone', 'bag', 'buds', null, null, null, null, null, null, null];

/** Names for tallies and the debug panel. */
export const ACT_NAME: string[] = ['none', 'phone (one hand)', 'phone', 'phone call', 'coffee', 'umbrella', 'talking', 'strap', 'pole', 'dozing', 'reading', 'bag strap', 'smoking', 'grab', 'pin down', 'guard', 'parcel', 'backpack', 'photo', 'shopping bag', 'earphones', 'applause', 'hands in pockets', 'arms folded', 'hands behind', 'at a railing', 'pushing a bicycle', 'rolling a suitcase'];

/**
 * Riders (vehicle and train occupants) carry their act and a glance in the pose number:
 * pose (0 drive, 1 sit, 2 stand, 3 ride) + 8 * act + 256 * look (0 ahead, 1 left, 2 right,
 * 3 up at the door display, 4 down).
 */
/** Added to a rider's number: he sits or stands in a bus, under its lamps. */
export const RIDER_LIT = 4096;
export const riderPose = (pose: number, act = 0, look = 0) => pose + 8 * act + 256 * look;
export const RIDER_LOOK: [number, number][] = [[0, 0], [0.85, 0.05], [-0.85, 0.05], [0, -0.28], [0, 0.3]];
