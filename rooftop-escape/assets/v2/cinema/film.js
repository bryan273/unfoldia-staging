// T-118 frame ranges at 24 fps. Both encodes use the same stereo mix and captions.
export const FPS = 24;
export const REELS = {
  night: { base: 'assets/v2/cinema/intro_v4', frames: 288, captions: [
    { start: 0, end: 72, key: 'film_night_0' },
    { start: 72, end: 120, key: 'film_night_1' },
    { start: 120, end: 188, key: 'film_night_2' },
    { start: 188, end: 243, key: 'film_night_3' },
    { start: 243, end: 288, key: 'film_night_4' },
  ] },
  c2: { base: 'assets/v2/cinema/chapter2_v4', frames: 144, captions: [
    { start: 0, end: 83, key: 'film_c2_0' },
    { start: 83, end: 144, key: 'film_c2_1' },
  ] },
  c3: { base: 'assets/v2/cinema/chapter3_v4', frames: 144, captions: [
    { start: 0, end: 87, key: 'film_c3_0' },
    { start: 87, end: 144, key: 'film_c3_1' },
  ] },
  c4: { base: 'assets/v2/cinema/chapter4_v4', frames: 144, captions: [
    { start: 0, end: 72, key: 'film_c4_0' },
    { start: 72, end: 144, key: 'film_c4_1' },
  ] },
  c5: { base: 'assets/v2/cinema/chapter5_v4', frames: 144, captions: [
    { start: 0, end: 65, key: 'film_c5_0' },
    { start: 65, end: 144, key: 'film_c5_1' },
  ] },
};
