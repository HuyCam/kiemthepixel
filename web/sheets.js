import cast from '../offline/assets/cast.png';
import places from '../offline/assets/places.png';
import garden from '../offline/assets/garden.png';
import moves from '../offline/assets/moves.png';
import extras from '../offline/assets/extras.png';
import general from '../offline/assets/general.png';
import ember from '../offline/assets/ember.png';
import palm from '../offline/assets/palm.png';
import sage from '../offline/assets/sage.png';
import dragon from '../offline/assets/dragon.png';
import fire from '../offline/assets/fire.png';
import aura from '../offline/assets/aura.png';
import demon from '../offline/assets/demon.png';
import skyspear from '../offline/assets/skyspear.png';
import heaven from '../offline/assets/heaven.png';
import army from '../offline/assets/army.png';
import guard from '../offline/assets/guard.png';
import kingfx from '../offline/assets/kingfx.png';
import flamefx from '../offline/assets/flamefx.png';
import palmfx from '../offline/assets/palmfx.png';
import swordfx from '../offline/assets/swordfx.png';
import avatar from '../offline/assets/avatar.png';
import monk from '../offline/assets/monk.png';
import monkfx from '../offline/assets/monkfx.png';
import duke from '../offline/assets/duke.png';
import dukefx from '../offline/assets/dukefx.png';
import lotus from '../offline/assets/lotus.png';
import lotusfx from '../offline/assets/lotusfx.png';
import venom from '../offline/assets/venom.png';
import venomfx from '../offline/assets/venomfx.png';
import frost from '../offline/assets/frost.png';
import frostfx from '../offline/assets/frostfx.png';
VK.sheets={cast,places,garden,moves,extras,general,ember,palm,sage,dragon,fire,aura,demon,skyspear,heaven,army,guard,kingfx,flamefx,palmfx,swordfx,avatar,monk,monkfx,duke,dukefx,lotus,lotusfx,venom,venomfx,frost,frostfx};
// Only the battle of a stage casts Kiếm Khí Tung Hoành, and that is dev only: a build holds none of it.
if(import.meta.env.MODE==='dev') {
  VK.sheets.stormfx=(await import('../offline/assets/stormfx.png')).default;
  VK.sheets.qiwave=(await import('../offline/assets/qiwave.png')).default;
}
