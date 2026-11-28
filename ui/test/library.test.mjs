import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { components, categories } from '../src/library-catalog.js';
import { actionButton } from '../src/kit-primitives.js';

test('catalog covers each shipped custom element once, with examples and integration contracts',async()=>{
  const sources=await Promise.all(['kit-elements.js','kit-learning.js','kit-display.js','kit-explainer.js','lesson-room.js'].map(file=>readFile(new URL(`../src/${file}`,import.meta.url),'utf8')));
  const registered=new Set(sources.flatMap(source=>[...source.matchAll(/['"](nota-[\w-]+)['"]\s*[:,]\s*Nota/g)].map(match=>match[1])));
  assert.deepEqual(new Set(components.map(component=>component.tag)),registered);
  assert.equal(new Set(components.map(component=>component.id)).size,components.length);
  for(const component of components){
    assert.ok(categories.includes(component.category));
    for(const key of ['description','behavior','usage','states','module'])assert.ok(component[key],`${component.id}: ${key}`);
    assert.ok(component.variants.length&&component.props.length&&component.events.length);
    if(component.id==='segments')for(const variant of component.variants){const options=JSON.parse(variant.attrs.options);assert.ok(options.length>=2&&options.length<=4);assert.ok(options.some(option=>option.value===variant.attrs.value));}
  }
});

test('shared native action primitive preserves classes and escapes labels/attributes',()=>{
  const html=actionButton({label:'Play <C> & E',action:'listen',secondary:true,disabled:true,attributes:{'aria-label':'Hear "chord"'}});
  assert.match(html,/type="button"/);
  assert.match(html,/class="nk-button nk-hit nk-secondary"/);
  assert.match(html,/data-action="listen"/);
  assert.match(html,/disabled=""/);
  assert.match(html,/Play &lt;C&gt; &amp; E/);
  assert.match(html,/aria-label="Hear &quot;chord&quot;"/);
});
