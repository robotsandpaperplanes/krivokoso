import { pitchClass, TUNING } from './music.js';

// These steps belong to the unpublished four-lesson course. An octave
// substitution is valid for a pitch class, but never for interval distance.
// Preserve the original instruments' two octaves and open-to-eighth fret.
export function checkPracticeNote(step, answer, midi, instrument) {
  if (pitchClass(midi) !== step.notes[answer.length]) return 'wrong';
  if (step.distance) {
    if (answer.length && midi - answer[0] !== step.distance) return 'distance';
    if (!answer.length) {
      const target = midi + step.distance;
      const reachable = instrument === 'piano'
        ? target >= 60 && target <= 84
        : TUNING.some(open => target >= open && target <= open + 8);
      if (!reachable) return 'lower';
    }
  }
  return answer.length + 1 === step.notes.length ? 'correct' : 'next';
}

// The recovered four-lesson course has its own accuracy score. Keep it separate
// from the Workshop pad's single-hit judgment. All times are milliseconds.
export function practiceRound(bpm, now) {
  const interval = 60000 / bpm;
  const start = now + 300;
  const targets = Array.from({ length: 8 }, (_, i) => start + (i + 4) * interval);
  return {
    interval,
    start,
    targets,
    opens: targets[0] - interval * 0.4,
    ends: start + 11.6 * interval,
  };
}

export function tapFeedback(time, { interval, targets, opens, ends }) {
  if (time < opens || time >= ends) return null;
  const target = targets.reduce((best, beat) => Math.abs(beat - time) < Math.abs(best - time) ? beat : best);
  const error = time - target;
  return Math.abs(error) < interval * 0.15 ? 'on-time' : error < 0 ? 'early' : 'late';
}

// Match in arrival order, consuming the closest remaining beat once. Missed
// beats and excess taps count in the denominator even when they score zero.
export function scoreTaps(taps, targets, interval) {
  const remaining = [...targets];
  const windowMs = interval * 0.45;
  let points = 0;
  for (const tap of taps) {
    let closest = -1;
    let distance = windowMs;
    remaining.forEach((target, index) => {
      const error = Math.abs(target - tap);
      if (error < distance) {
        closest = index;
        distance = error;
      }
    });
    if (closest >= 0) {
      points += 1 - distance / windowMs;
      remaining.splice(closest, 1);
    }
  }
  const accuracy = Math.round(points / Math.max(targets.length, taps.length, 1) * 100);
  return { accuracy, hits: targets.length - remaining.length, total: targets.length };
}
