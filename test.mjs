import assert from 'node:assert/strict';
import {parsePlaylist,groupSegments} from './ai-hls.mjs';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const master='#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=300000\nlo/index.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=800000\nhi/index.m3u8';
assert.equal(parsePlaylist(master,'https://example.com/a/index.m3u8').variants[0].url,'https://example.com/a/lo/index.m3u8');
const media='#EXTM3U\n#EXTINF:12,\na.ts\n#EXTINF:12,\nb.ts\n#EXTINF:8,\nc.ts\n#EXT-X-ENDLIST';
const groups=groupSegments(parsePlaylist(media,'https://example.com/a/').segments);assert.deepEqual(groups.map(g=>[g[0].start,g.at(-1).end]),[[0,24],[24,32]]);
assert.throws(()=>parsePlaylist('#EXTM3U\n#EXT-X-KEY:METHOD=AES-128\n'+media.split('\n').slice(1).join('\n'),'https://example.com/'),/加密/);
assert.throws(()=>parsePlaylist(media.replace('#EXT-X-ENDLIST',''),'https://example.com/'),/点播/);
console.log('PASS: master/media playlist, grouping, encrypted/live refusal');
const dir=mkdtempSync(join(tmpdir(),'libretv-ai-'));
try{
 const path=join(dir,'sample.ts');execFileSync('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=3','-c:a','aac','-f','mpegts',path]);
 const route=join(dir,'route.mjs');writeFileSync(route,readFileSync(new URL('./route.js',import.meta.url)));
 process.env.GROQ_API_KEY='mock';process.env.AI_SUBTITLE_TOKEN='test-token-123456789';process.env.AI_DAILY_SECONDS='3600';
 const nativeFetch=globalThis.fetch;
 const samples=[['ja','こんにちは'],['en','Hello'],['ko','안녕하세요'],['th','สวัสดี'],['vi','Xin chào'],['fr','Bonjour'],['zh','你好']];
 try {
 for(const [code,original] of samples) for(const mode of ['auto',code]) {
   const {POST}=await import('file://'+route+'?case='+code+'-'+mode);let calls=0;
   globalThis.fetch=async (url,init)=>{calls++;if(url.endsWith('/audio/transcriptions')){const audio=init.body.get('file');const bytes=Buffer.from(await audio.arrayBuffer());assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.ok(bytes.length>32000);assert.equal(init.body.get('language'),mode==='auto'?null:code);return Response.json({language:code,segments:[{start:0,end:2,text:original,no_speech_prob:0}]});}assert.ok(url.endsWith('/chat/completions'));const body=JSON.parse(init.body);assert.deepEqual(JSON.parse(body.messages[1].content),[{id:0,original}]);return Response.json({choices:[{message:{content:'{"translations":[{"id":0,"zh":"你好"}]}'}}]});};
   const req=(token,lang=mode)=>new Request('https://example.com/api/ai-subtitles',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-AI-Token':token,'X-AI-Language':lang},body:readFileSync(path)});
   assert.equal((await POST(req('wrong'))).status,401);assert.equal((await POST(req(process.env.AI_SUBTITLE_TOKEN,'invalid'))).status,400);const r=await POST(req(process.env.AI_SUBTITLE_TOKEN));assert.equal(r.status,200);const d=await r.json();assert.equal(d.language,code);assert.equal(d.cues[0].original,original);assert.equal(d.cues[0].zh,'你好');assert.equal(calls,2);assert.equal((await POST(req(process.env.AI_SUBTITLE_TOKEN))).status,429);
 }
 }finally{globalThis.fetch=nativeFetch;}
 console.log('PASS: 14 auto/manual cases for 7 languages, real TS-to-WAV, mocked ASR/translation, invalid language, auth, rate limit');
}finally{rmSync(dir,{recursive:true,force:true});}
