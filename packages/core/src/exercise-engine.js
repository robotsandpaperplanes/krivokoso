import { isMidi, pitchClass, pitchClassSet } from './music.js';

/** Pure answer rules; UI components never decide correctness. */
export function validateAnswer(exercise, answer) {
  if(exercise.type==='choice')return typeof answer==='string'&&answer===exercise.answer;
  if(!Array.isArray(answer)||answer.length!==exercise.interaction.count||!answer.every(isMidi))return false;
  if(exercise.interaction.mode==='midi-sequence')return answer.every((n,i)=>n===exercise.answer[i]);
  return JSON.stringify(pitchClassSet(answer))===JSON.stringify(pitchClassSet(exercise.answer));
}
export function createExerciseState(e) {return {answer:e.type==='choice'?e.initial.choice:[...e.initial.notes],attempts:0,correct:false,hintsUsed:0,checked:false};}
export function canSubmit(e,state){return !state.correct && (e.retry.maxAttempts===null||state.attempts<e.retry.maxAttempts);}
export function collectNote(e,state,midi) {
  if(e.type!=='note-selection'||!canSubmit(e,state))return;
  if(e.interaction.mode==='pitch-class-set') {
    if(state.answer.some(n=>pitchClass(n)===pitchClass(midi)))return;
  }
  state.answer.push(midi);if(state.answer.length>e.interaction.count)state.answer.shift();state.checked=false;
}
export function submitAnswer(e,state) {
  if(!canSubmit(e,state))return null;
  state.attempts++;state.correct=validateAnswer(e,state.answer);state.checked=true;
  return {exerciseId:e.id,attempt:state.attempts,correct:state.correct,answer:Array.isArray(state.answer)?[...state.answer]:state.answer,hintsUsed:state.hintsUsed};
}

/** @param {import('./learning-contracts.js').Exercise} exercise
 * @param {import('./learning-contracts.js').ExerciseState} state
 * @param {import('./learning-contracts.js').BlockAction} action
 * @param {boolean} allowHint */
export function applyExerciseAction(exercise, state, action, allowHint) {
  if (!canSubmit(exercise, state)) return null;
  switch (action.type) {
    case 'note':
      if (isMidi(action.midi)) collectNote(exercise, state, action.midi);
      break;
    case 'choice':
      if (exercise.type === 'choice' && exercise.interaction.options.some(option => option.value === action.value)) {
        state.answer = action.value;
        state.checked = false;
      }
      break;
    case 'clear':
      state.answer = exercise.type === 'choice' ? null : [];
      state.checked = false;
      break;
    case 'hint':
      if (allowHint) state.hintsUsed = Math.min(exercise.hints.length, state.hintsUsed + 1);
      break;
    case 'submit':
      return submitAnswer(exercise, state);
  }
  return null;
}
