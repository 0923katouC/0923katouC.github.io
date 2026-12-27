// Construct geometry without blocking camera input or the site's navigation.
// Transfer buffers, including instance data and tiled surfaces, exactly once.
import {buildWorld} from './world.mjs?v=6';
import {buildQuarter} from './districts.mjs?v=6';

function transfer(part) {
  const buffers=[part.positions.buffer,part.colors.buffer];
  if(part.boxes)buffers.push(part.boxes.buffer);
  for(const detail of part.details||[])buffers.push(detail.buffer);
  for(const tile of part.tiles||[])buffers.push(tile.positions.buffer,tile.uv.buffer,tile.colors.buffer);
  return buffers;
}
const world=buildWorld();
self.postMessage({world},world.flatMap(transfer));
for(let i=0;i<7;i++){
  const data=buildQuarter(i);
  self.postMessage({data},transfer(data));
}
self.close();
