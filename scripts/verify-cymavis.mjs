// Run from a directory with cymavis-mcp@0.9.0 installed (no server at runtime).
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {FIGURES,frequencyFacts,figureIndex} from '../dist/cymavis.js';
import {presets,referenceLink} from '../dist/frequencies.js';
import {plateGrid} from '../dist/plate.js';
const require=createRequire(resolve('verify.cjs'));
const entry=require.resolve('cymavis-mcp');
const sdk=createRequire(entry);
const {Client}=await import(pathToFileURL(sdk.resolve('@modelcontextprotocol/sdk/client/index.js')));
const {StdioClientTransport}=await import(pathToFileURL(sdk.resolve('@modelcontextprotocol/sdk/client/stdio.js')));
const client=new Client({name:'cymatics-studio',version:'1.0'});
await client.connect(new StdioClientTransport({command:process.execPath,args:[entry]}));
async function call(name,args){
 const result=await client.callTool({name,arguments:args});
 assert(!result.isError,result.content[0].text);
 return JSON.parse(result.content[0].text);
}
async function check(hz){
 const r=await call('cymatics_frequency',{hz});
 const facts=frequencyFacts(hz);
 assert.equal(facts.chladniMode,r.squarePlateMode,'mode at '+hz);
 assert.equal(facts.note,r.note);
 assert.equal(facts.noteHz,r.noteHz);
 assert.equal(facts.cents+0,r.centsFromNote); // JSON treats negative zero as zero.
 assert.equal(facts.wavelengthCm,r.wavelengthInAirCm);
 assert.equal(facts.periodMs,r.periodMs);
 return r.squarePlateMode;
}
try{
 assert.equal(client.getServerVersion().version,'0.9.0');
 const modes=new Set();
 for(let hz=20;hz<=5000;hz++){
  modes.add(await check(hz));
  assert.equal(figureIndex(hz),modes.size-1);
 }
 assert.equal(modes.size,70);
 for(let i=1;i<FIGURES.length;i++){
  const boundary=20*250**(i/(FIGURES.length-1));
  assert.notEqual(await check(boundary-1e-7),await check(boundary+1e-7));
 }
 assert.equal(presets.length,20);
 for(const hz of [...presets,20,5000]){
  const {url}=await call('cymatics_link',{tool:'chladni',mode:'chladni',color:'gold',f:hz});
  assert.equal(url,referenceLink(hz));
 }
 assert.equal(plateGrid(432,168),plateGrid(440,168));
 assert.notEqual(plateGrid(528,168),plateGrid(440,168));
 assert.equal(plateGrid(5000,168)[0],0);
 assert.equal(plateGrid(4999,168)[0],1);
 console.log('CymaVis MCP 0.9.0 · 4,981 integer frequencies, 70 signed modes, both sides of 69 boundaries and 22 links verified.');
}finally{await client.close()}
