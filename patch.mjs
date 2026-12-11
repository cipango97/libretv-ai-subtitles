// SPDX-License-Identifier: AGPL-3.0-or-later
import fs from 'node:fs';
const p='src/components/player-shell.tsx';let s=fs.readFileSync(p,'utf8');
const anchor="import Artplayer from 'artplayer';";
const slot='<div ref={containerRef} className="w-full h-full" style={{ WebkitTouchCallout: \'none\' }} />';
if(!s.includes(anchor)||!s.includes(slot))throw Error('Unsupported upstream version: player anchors not found');
s=s.replace(anchor,anchor+"\nimport { AiSubtitles } from './ai-subtitles';");
s=s.replace(slot,slot+'\n      <AiSubtitles url={url} containerRef={containerRef} adFilter={adFilter} />');
fs.writeFileSync(p,s);
