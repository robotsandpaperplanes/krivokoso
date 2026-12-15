// Shared light-DOM action markup. Hosts retain their native button semantics/events.
export const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function actionButton({label='', action, secondary=false, disabled=false, className, attributes={}}={}) {
  const attrs={type:'button',class:className||`nk-button nk-hit${secondary?' nk-secondary':''}`,...attributes};
  if(action)attrs['data-action']=action;
  if(disabled)attrs.disabled='';
  return `<button ${Object.entries(attrs).map(([key,value])=>`${key}="${escapeText(value)}"`).join(' ')}>${escapeText(label)}</button>`;
}
