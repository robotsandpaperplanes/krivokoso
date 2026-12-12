// Shared inventory: educational metadata and renderer key, independent of DOM/content.
const entries = [
  ['introduction','Orient the learner to an objective.','copy','acknowledge'],
  ['explanation','Explain a musical relationship; optionally reveal more detail.','copy','acknowledge'],
  ['definition','Name and define a musical term.','definition','acknowledge'],
  ['interactive-demonstration','Explore a relationship with a playable musical control.','demo','interaction'],
  ['audio-example','Listen to a configured pitch example.','audio','interaction'],
  ['comparison','Compare two labeled musical examples.','comparison','interaction'],
  ['practice-instructions','Describe the task independently of its implementation.','copy','acknowledge'],
  ['guided-practice','Apply a concept with on-demand contextual hints.','exercise','correct'],
  ['independent-practice','Apply a concept without revealing hints.','exercise','correct'],
  ['knowledge-check','Check an answer and explain the result.','exercise','correct'],
  ['hint','Offer optional support through progressive disclosure.','hint','acknowledge'],
  ['feedback','Explain a success or a misconception.','feedback','acknowledge'],
  ['summary','Consolidate the lesson’s key idea.','copy','acknowledge'],
  ['lesson-completion','Close the local lesson; course decisions belong to the Learning Engine.','copy','acknowledge'],
];
export const blockRegistry = Object.freeze(Object.fromEntries(entries.map(([type,purpose,renderer,completion])=>[type,Object.freeze({type,purpose,renderer,completion})])));
export const exerciseBlockTypes = ['guided-practice','independent-practice','knowledge-check'];
