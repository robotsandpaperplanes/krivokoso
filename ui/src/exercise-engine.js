/** Pure answer rules; UI components never decide correctness. */
export function validateAnswer(exercise, answer) {
  if(exercise.type==='choice')return typeof answer==='string'&&answer===exercise.answer;
  if(!Array.isArray(answer)||answer.length!==exercise.interaction.count||!answer.every(n=>Number.isInteger(n)&&n>=0&&n<=127))return false;
  if(exercise.interaction.mode==='midi-sequence')return answer.every((n,i)=>n===exercise.answer[i]);
  const classes=a=>[...new Set(a.map(n=>((n%12)+12)%12))].sort((a,b)=>a-b);
  return JSON.stringify(classes(answer))===JSON.stringify(classes(exercise.answer));
}
export function createExerciseState(e) {return {answer:e.type==='choice'?e.initial.choice:[...e.initial.notes],attempts:0,correct:false,hintsUsed:0,checked:false};}
export function canSubmit(e,state){return !state.correct && (e.retry.maxAttempts===null||state.attempts<e.retry.maxAttempts);}
export function collectNote(e,state,midi) {
  if(e.type!=='note-selection'||!canSubmit(e,state))return;
  if(e.interaction.mode==='pitch-class-set') {
    if(state.answer.some(n=>n%12===midi%12))return;
  }
  state.answer.push(midi);if(state.answer.length>e.interaction.count)state.answer.shift();state.checked=false;
}
export function submitAnswer(e,state) {
  if(!canSubmit(e,state))return null;
  state.attempts++;state.correct=validateAnswer(e,state.answer);state.checked=true;
  return {exerciseId:e.id,attempt:state.attempts,correct:state.correct,answer:Array.isArray(state.answer)?[...state.answer]:state.answer,hintsUsed:state.hintsUsed};
}
