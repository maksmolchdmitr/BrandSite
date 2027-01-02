// The IDs are the camera presets in createItemViewer. Shortcuts and the
// popup share this order, without changing saved preset numbers.
export const townPlaces = [
  { key: 'fountainPlace', digit: 1, views: [[0,'closeView'],[4,'bowlsView'],[8,'jetsView']] },
  { key: 'pondPlace', digit: 2, views: [[1,'pondView'],[3,'deckView'],[9,'walkView'],[14,'streetView'],[18,'shoreStreet'],[19,'roadPond'],[25,'farStreet']] },
  { key: 'hallPlace', digit: 3, views: [[6,'entranceView'],[5,'hallView'],[10,'wingView'],[11,'squareView'],[24,'hallStreet']] },
  { key: 'parkView', digit: 4, views: [[7,'parkView'],[12,'alleyView'],[23,'parkStreet']] },
  { key: 'fireView', digit: 5, views: [[17,'fireView']] },
  { key: 'schoolView', digit: 6, views: [[21,'schoolView']] },
  { key: 'studioView', digit: 7, views: [[20,'studioView']] },
  { key: 'kirovaView', digit: 8, views: [[16,'kirovaView']] },
  { key: 'sovietView', digit: 9, views: [[22,'sovietView']] },
  { key: 'overviewPlace', digit: 0, views: [[15,'districtView'],[2,'topView'],[13,'aerialView']] },
];

export const gardenPlaces = ['frontView','rightView','leftView','topView']
  .map((key,i)=>({key,digit:i+1,views:[[i,key]]}));

export const seasonChoices = ['auto','winter','spring','summer','autumn'];

export function sceneShortcut(event, places, current, season) {
  const {code, shiftKey, ctrlKey, metaKey, altKey, isComposing} = event;
  if (ctrlKey || metaKey || altKey || isComposing) return;
  if (code==='KeyC' && season) {
    const n=seasonChoices.length;
    return {season:seasonChoices[(seasonChoices.indexOf(season)+(shiftKey?-1:1)+n)%n]};
  }
  if (shiftKey) return;
  if (code==='BracketLeft' || code==='BracketRight') {
    const ids=places.flatMap(place=>place.views.map(([id])=>id));
    const step=code==='BracketRight'?1:-1;
    return {view:ids[(ids.indexOf(current)+step+ids.length)%ids.length]};
  }
  const digit=code?.match(/^(?:Digit|Numpad)(\d)$/);
  const place=digit && places.find(p=>p.digit===Number(digit[1]));
  if (place) {
    const i=place.views.findIndex(([id])=>id===current);
    return {view:place.views[(i+1)%place.views.length][0]};
  }
}
