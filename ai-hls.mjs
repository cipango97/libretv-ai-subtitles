// SPDX-License-Identifier: AGPL-3.0-or-later
export function parsePlaylist(text, base) {
  const lines = text.trim().split(/\r?\n/).map(s => s.trim());
  if (lines[0] !== '#EXTM3U') throw Error('不是 HLS 播放列表');
  const variants=[]; const segments=[]; let duration=0, cursor=0, variant=null;
  const resolve = s => { const u = new URL(s, base); if (!['http:','https:'].includes(u.protocol)) throw Error('不支持的协议'); return u.href; };
  for (const l of lines) {
    if (l.startsWith('#EXT-X-STREAM-INF:')) {
      variant={bandwidth:Number(l.match(/(?:[:,])BANDWIDTH=(\d+)/)?.[1] || 999999999), separateAudio:/(?:[:,])AUDIO=/.test(l)}; continue;
    }
    if (/^#EXT-X-KEY:/.test(l) && !/(?:[:,])METHOD=NONE(?:,|$)/.test(l)) throw Error('不支持加密 HLS');
    if (/^#EXT-X-(MAP|BYTERANGE|DISCONTINUITY|GAP)(:|$)/.test(l)) throw Error('暂不支持 fMP4、字节范围或不连续分片');
    if (l.startsWith('#EXTINF:')) {duration=Number.parseFloat(l.slice(8)); continue;}
    if (!l || l.startsWith('#')) continue;
    if (variant) { variants.push({...variant,url:resolve(l)}); variant=null; continue; }
    if (duration>0 && Number.isFinite(duration)) {segments.push({url:resolve(l),start:cursor,end:cursor+duration}); cursor+=duration; duration=0;}
  }
  if (variants.length) { const supported=variants.filter(v=>!v.separateAudio).sort((a,b)=>a.bandwidth-b.bandwidth); if(!supported.length) throw Error('暂不支持独立音轨'); return {variants:supported,segments:[]}; }
  if (!lines.includes('#EXT-X-ENDLIST') || !segments.length) throw Error('仅支持完整 HLS 点播列表');
  return {variants:[],segments};
}
export function groupSegments(segments, seconds=24) {
  const groups=[]; let group=[];
  for (const s of segments) { if (s.end-s.start>35) throw Error('单分片过长'); if(group.length && s.end-group[0].start>35) {groups.push(group);group=[];} group.push(s); if(s.end-group[0].start>=seconds){groups.push(group);group=[];} }
  if(group.length)groups.push(group); return groups;
}
