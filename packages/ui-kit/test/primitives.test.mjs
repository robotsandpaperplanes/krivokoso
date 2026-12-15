import test from 'node:test';
import assert from 'node:assert/strict';
import { actionButton } from '../src/elements/kit-primitives.js';

test('shared native action primitive preserves classes and escapes labels/attributes',()=>{
  const html=actionButton({label:'Play <C> & E',action:'listen',secondary:true,disabled:true,attributes:{'aria-label':'Hear "chord"'}});
  assert.match(html,/type="button"/);
  assert.match(html,/class="nk-button nk-hit nk-secondary"/);
  assert.match(html,/data-action="listen"/);
  assert.match(html,/disabled=""/);
  assert.match(html,/Play &lt;C&gt; &amp; E/);
  assert.match(html,/aria-label="Hear &quot;chord&quot;"/);
});
