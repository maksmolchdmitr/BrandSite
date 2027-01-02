<template>
  <div ref="picker" class="picker" @focusout="leave" @keydown.esc="escape">
    <button ref="placeButton" type="button" class="trigger placeButton"
      :aria-expanded="menu==='places'" :aria-label="placeTitle" :title="placeTitle"
      @click="toggle('places')" @keydown.down.prevent="open('places')">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>
      </svg>
      <span>{{ t('items.'+currentView[1]) }}</span>
      <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
    </button>
    <button v-if="season" ref="seasonButton" type="button" class="trigger seasonButton"
      :aria-expanded="menu==='seasons'" :aria-label="seasonTitle" :title="seasonTitle"
      @click="toggle('seasons')" @keydown.down.prevent="open('seasons')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[season]"/></svg>
      <span>{{ t('items.'+season) }}</span>
      <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
    </button>

    <div v-if="menu" ref="panel" class="choices" :class="{narrow: !grid}" role="group"
      :aria-label="heading" @keydown="navigate" @wheel.stop>
      <div class="heading">
        <button v-if="sub" type="button" class="back" :aria-label="t('items.places')" @click="back">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4-6 6 6 6"/></svg>
        </button>
        <strong>{{ heading }}</strong>
        <small v-if="season">{{ menu==='seasons'?'C':sub?'[  ]':'1 – 9, 0' }}</small>
      </div>
      <div class="choicesList" :class="{grid}">
        <template v-if="menu==='seasons'">
          <button v-for="name in seasonChoices" :key="name" type="button" :data-season="name"
            :aria-pressed="name===choice" @click="select({season:name})">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[name]"/></svg>
            {{ t('items.'+name) }}
            <svg v-if="name===choice" class="end" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-8"/></svg>
          </button>
        </template>
        <template v-else-if="sub">
          <button v-for="[id,key] in sub.views" :key="id" type="button" :data-view="id"
            :aria-pressed="id===view" @click="select({view:id})">
            {{ t('items.'+key) }}
            <svg v-if="id===view" class="end" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-8"/></svg>
          </button>
        </template>
        <template v-else>
          <button v-for="place in places" :key="place.key" type="button" :data-place="place.digit"
            :aria-pressed="active.key===place.key" @click="choose(place)">
            <kbd>{{ place.digit }}</kbd>{{ t('items.'+place.key) }}
            <svg v-if="place.views.length>1" class="end" viewBox="0 0 20 20" aria-hidden="true"><path d="m8 5 5 5-5 5"/></svg>
          </button>
        </template>
      </div>
    </div>
  </div>
</template>
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import i18n from '@/i18n';
import { sceneShortcut, seasonChoices } from '@/items/sceneOptions.js';

const props=defineProps({ places:Array, view:Number, season:String, choice:String });
const emit=defineEmits(['view','season','open']);
const t=key=>i18n.global.t(key);
const icons={
  auto:'M20 10a8 8 0 1 0-1 6M20 5v5h-5M12 7v5l3 2',
  winter:'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-.3L6 6m14 8-4 .3 2 3.7M4 14l4 .3L6 18m14-8-4-.3L18 6',
  spring:'M12 21v-7C12 8 7 8 3 8c0 6 4 8 9 8m0-4c0-6 4-9 10-9 0 7-5 9-10 9M6 21h12',
  summer:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  autumn:'M19 3C16 7 6 3 5 13c-1 9 11 8 14 2 2-4 1-9 0-12ZM3 21l12-10',
};
const picker=ref(), panel=ref(), placeButton=ref(), seasonButton=ref();
const menu=ref(''), sub=ref(null);
const active=computed(()=>props.places.find(p=>p.views.some(([id])=>id===props.view)) || props.places[0]);
const currentView=computed(()=>active.value.views.find(([id])=>id===props.view) || active.value.views[0]);
const grid=computed(()=>menu.value==='places' && !sub.value && props.places.length>5);
const heading=computed(()=>t('items.'+(sub.value?.key ?? (menu.value==='seasons'?'season':props.season?'places':'view'))));
const placeTitle=computed(()=>t('items.'+(props.season?'places':'view'))+' · '+t('items.'+currentView.value[1]));
const seasonTitle=computed(()=>t('items.season')+' · '+t('items.'+props.season)+(props.choice==='auto'?' · '+t('items.auto'):''));

function close(restore=false) {
  const button=menu.value==='seasons'?seasonButton.value:placeButton.value;
  menu.value='';
  sub.value=null;
  if(restore) button?.focus({preventScroll:true});
}
async function focusSelection(selector='[aria-pressed="true"]') {
  await nextTick();
  const button=panel.value?.querySelector(selector) || panel.value?.querySelector('.choicesList button');
  button?.focus({preventScroll:true});
  if(button && panel.value) panel.value.scrollTop=Math.max(0,button.offsetTop-panel.value.clientHeight+button.offsetHeight+6);
}
function open(name) {
  emit('open');
  sub.value=null;
  menu.value=name;
  focusSelection();
}
function toggle(name) { menu.value===name ? close() : open(name); }
function select(action) {
  if(action.season) emit('season',action.season);
  else emit('view',action.view);
  if(menu.value) close(true);
}
function choose(place) {
  if(place.views.length===1) return select({view:place.views[0][0]});
  sub.value=place;
  focusSelection();
}
function back() {
  const digit=sub.value.digit;
  sub.value=null;
  focusSelection('[data-place="'+digit+'"]');
}
function escape(e) {
  if(!menu.value) return;
  e.stopPropagation();
  e.preventDefault();
  sub.value ? back() : close(true);
}
function navigate(e) {
  const columns=grid.value?2:1;
  const delta={ArrowDown:columns,ArrowUp:-columns,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(!delta) return;
  e.preventDefault();
  const buttons=[...panel.value.querySelectorAll('.choicesList button')];
  const i=buttons.indexOf(e.target);
  buttons[(i+delta+buttons.length)%buttons.length].focus();
}
function leave(e) {
  if(e.relatedTarget && !picker.value.contains(e.relatedTarget)) close();
}
function outside(e) { if(menu.value && !picker.value.contains(e.target)) close(); }
function shortcut(e) {
  if(e.defaultPrevented || e.repeat || e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="slider"]')) return;
  const exhibit=picker.value.closest('.exhibit');
  if(e.target!==document.body && !exhibit.contains(e.target)) return;
  const rect=exhibit.getBoundingClientRect();
  if(rect.bottom<=0 || rect.top>=window.innerHeight) return;
  const action=sceneShortcut(e,props.places,props.view,props.season && props.choice);
  if(action) { e.preventDefault(); select(action); }
}
onMounted(()=>{
  document.addEventListener('pointerdown',outside);
  document.addEventListener('keydown',shortcut);
});
onBeforeUnmount(()=>{
  document.removeEventListener('pointerdown',outside);
  document.removeEventListener('keydown',shortcut);
});
</script>
<style scoped>
.picker { display:flex; gap:8px; color:#35402c; --paper:#f7f9f3; --line:#dfe6dc; --hover:#e6ecdf; --active:#254c3e; }
button { font:inherit; border:0; color:inherit; background:none; cursor:pointer; display:flex; align-items:center; gap:7px; }
button:focus-visible { outline:2px solid #9273f5; outline-offset:-2px; }
svg { flex:none; width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.75; stroke-linecap:round; stroke-linejoin:round; }
.trigger { box-sizing:border-box; height:42px; padding:0 12px; font-size:16px; border:1px solid var(--line); background:var(--paper); border-radius:14px; }
.trigger span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.placeButton { width:220px; }
.seasonButton { width:122px; }
.chevron { width:15px; margin-left:auto; }
.trigger[aria-expanded=true] .chevron { transform:rotate(180deg); }
.choices { position:absolute; z-index:4; bottom:50px; right:0; padding:9px; box-sizing:border-box; width:min(356px,100vw - 56px); max-height:min(350px,60svh); overflow:auto; overscroll-behavior:contain; border-radius:17px; background:var(--paper); box-shadow:0 6px 24px #13241d29; }
.choices.narrow { width:min(228px,100vw - 56px); }
.heading { display:flex; align-items:center; gap:4px; padding:2px 8px 8px; min-height:28px; font-size:18px; }
.heading small { margin-left:auto; font:12px system-ui; opacity:.72; }
.back { padding:5px; margin-left:-6px; border-radius:50%; }
.choicesList { display:grid; gap:3px; }
.grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
.choicesList button { border-radius:10px; padding:6px 7px; min-height:38px; text-align:left; font-size:15px; gap:5px; line-height:1.1; }
button:hover { background:var(--hover); }
.choicesList [aria-pressed=true] { color:white; background:var(--active); }
.end { margin-left:auto; width:15px; }
kbd { font:12px system-ui; color:inherit; opacity:.8; text-align:center; width:14px; flex:none; }
@media(max-width:700px) {
  .picker { gap:6px; }
  .choices { max-height:clamp(280px,70svh - 80px,350px); }
  .trigger { font-size:14px; padding:0 9px; gap:4px; }
  .placeButton { width:min(200px,100vw - 202px); }
  .seasonButton { width:42px; justify-content:center; }
  .seasonButton span, .seasonButton .chevron { display:none; }
  .choicesList button { font-size:14px; padding:6px; gap:4px; }
}
@media(max-width:360px) {
  .placeButton>svg:first-child { display:none; }
  .choicesList button { font-size:13px; }
  .placeButton svg:first-child { display:none; }
}
@media(prefers-color-scheme:dark) {
  .picker { color:#e1e9da; --paper:#343c2f; --line:#4a5444; --hover:#46503e; --active:#416951; }
}
</style>
