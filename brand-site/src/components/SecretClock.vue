<template>
  <svg class="timeDial" viewBox="-100 -100 200 200"
    @pointerdown="grab" @pointermove="move" @pointerup="release"
    @lostpointercapture="release" @pointercancel="release">
    <circle r="98" fill="#203d35" stroke="#cfac68" stroke-width="2"/>
    <g v-for="i in 60" :key="i" :transform="`rotate(${i * 6})`">
      <path :d="i%5 ? 'M0 -93v3' : 'M0 -93v8'" :stroke="i%5 ? '#91a39a' : '#f7d396'" :stroke-width="i%5 ? 1 : 2"/>
    </g>
    <text v-for="i in 12" :key="'n'+i" :x="72*Math.sin(i*Math.PI/6)" :y="72*-Math.cos(i*Math.PI/6)+5">{{ i }}</text>
    <g v-for="h in [true,false]" :key="String(h)" role="slider" tabindex="0"
      :aria-label="$t(h?'items.hourHand':'items.minuteHand')" :aria-valuenow="h?Math.floor(value/60):value%60"
      :aria-valuemin="0" :aria-valuemax="h?23:59" :aria-valuetext="label"
      :transform="`rotate(${value * (h ? .5 : 6)})`"
      @keydown.up.right.prevent="step(h,1)" @keydown.down.left.prevent="step(h,-1)">
      <path :d="h?'M0 9V-54':'M0 11V-84'" :stroke="h?'#ffd180':'#f1fff8'"
        :stroke-width="h?7:3" stroke-linecap="round"/>
      <circle :cy="h?-54:-84" r="5" :fill="h?'#ffd180':'#f1fff8'" stroke="#203d35"/>
    </g>
    <circle r="6" fill="#d28747" stroke="#ffe0a2" stroke-width="2"/>
  </svg>
</template>
<script setup>
import { grabHand, wrapMinute } from '@/items/clockHands.js';
const props = defineProps({value:Number, label:String});
const emit = defineEmits(['change']);
let drag, id;
function point(e) {
  const r=e.currentTarget.getBoundingClientRect();
  return [2*(e.clientX-r.left)/r.width-1, 1-2*(e.clientY-r.top)/r.height];
}
function grab(e) {
  if (!e.isPrimary || e.button !== 0 || drag) return;
  const [x,y]=point(e);
  if (Math.hypot(x,y)<.14) return;
  drag=grabHand(props.value,x,y);
  id=e.pointerId;
  e.currentTarget.setPointerCapture(id);
}
function move(e) {
  if (!drag || e.pointerId!==id) return;
  const value=drag(...point(e));
  if (value!==undefined && value!==props.value) emit('change',value);
}
function release(e) {
  if (e.pointerId===id) drag=null;
}
function step(hour,sign) { emit('change',wrapMinute(props.value+sign*(hour?60:1))); }
</script>
<style scoped>
.timeDial { display:block; width:min(174px, 42svh, 100%); margin:9px auto; touch-action:none; cursor:grab; user-select:none; }
.timeDial:active { cursor:grabbing; }
.timeDial text { font:600 14px system-ui; fill:#fffae8; text-anchor:middle; }
.timeDial g:focus-visible { outline:none; }
.timeDial g:focus-visible circle { stroke:#fa9466; stroke-width:4; }
</style>
