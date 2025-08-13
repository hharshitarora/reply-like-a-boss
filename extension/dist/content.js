function j(t){if(t instanceof HTMLTextAreaElement||t instanceof HTMLInputElement){const s=t.selectionStart??0,i=t.selectionEnd??0;return(t.value||"").slice(s,i)}const o=document.getSelection();if(!o||o.rangeCount===0)return"";const e=o.getRangeAt(0);return t.contains(e.commonAncestorContainer)?e.toString():""}function G(t,o){if(t instanceof HTMLTextAreaElement||t instanceof HTMLInputElement){const p=t.selectionStart??0,y=t.selectionEnd??0,u=t.value,f=u.slice(0,p),A=u.slice(y);t.value=f+o+A;const L=f.length+o.length;return t.selectionStart=t.selectionEnd=L,t.dispatchEvent(new Event("input",{bubbles:!0})),{undo:()=>{t.value=u,t.dispatchEvent(new Event("input",{bubbles:!0}))}}}const e=document.getSelection();if(!e||e.rangeCount===0)return null;const s=e.getRangeAt(0);if(!t.contains(s.commonAncestorContainer))return null;const i=t.innerHTML;s.deleteContents();const d=document.createTextNode(o);s.insertNode(d),e.removeAllRanges();const a=document.createRange();return a.setStartAfter(d),a.collapse(!0),e.addRange(a),{undo:()=>{t.innerHTML=i}}}function K(t,o){const e=t.trim();if(!e)return["Select text to rewrite.","Select text to rewrite."];switch(o){case"polite-firm":return[P(`${w(e)} Please confirm.`),P(`Let’s proceed: ${w(e)} Thanks.`)];case"confident":return[`${w(e)} Please confirm by EOD.`,`Action: ${w(e)}.`];case"no-nonsense":return[`${w(e)}. Send by 5pm.`,`${w(e)}. No blockers.`]}}function w(t){return t.replace(/\bjust\b/gi,"").replace(/\bsorry\b/gi,"").replace(/\bI think\b/gi,"").replace(/\s{2,}/g," ").trim()}function P(t){return t.replace(/\.$/,"")+", please."}function V(){return location.host.endsWith("slack.com")}function J(){const t=['[data-qa="message_input"] [contenteditable="true"]','[data-qa="message_input"] div[role="textbox"]','div.p-message_input_field [contenteditable="true"]'];for(const o of t){const e=document.querySelector(o);if(e)return e}return null}function Q(t){const o=J();if(!o)return null;const e=o.innerHTML;try{if(!document.execCommand("insertText",!1,t)){const i=document.getSelection();if(!i||i.rangeCount===0)return null;const d=i.getRangeAt(0);d.deleteContents(),d.insertNode(document.createTextNode(t))}return o.dispatchEvent(new Event("input",{bubbles:!0})),{undo:()=>{o.innerHTML=e,o.dispatchEvent(new Event("input",{bubbles:!0}))}}}catch{return null}}async function X(t,o,e){throw new Error("API not configured")}const l=8;function Y({anchorEl:t,targetEl:o}){R();const e=document.createElement("div");e.className="bossdial-popover",Object.assign(e.style,{position:"fixed",maxWidth:`${Math.max(260,Math.min(320,window.innerWidth-l*2))}px`,width:"calc(min(320px, 100vw - 16px))",background:"#FFFFFF",border:"1px solid #E5E7EB",borderRadius:"12px",boxShadow:"0 12px 28px rgba(0,0,0,0.14)",padding:"12px",zIndex:"2147483647",visibility:"hidden"}),e.innerHTML=U(),document.body.appendChild(e);const s=e.querySelector('[data-opt="A-text"]'),i=e.querySelector('[data-opt="B-text"]'),d=e.querySelector('[data-opt="A-replace"]'),a=e.querySelector('[data-opt="B-replace"]'),p=e.querySelector('[data-opt="A-copy"]'),y=e.querySelector('[data-opt="B-copy"]'),u=e.querySelector('[data-opt="A-undo"]'),f=e.querySelector('[data-opt="B-undo"]');async function A(){const n=j(o),r=s==null?void 0:s.closest(".bd-card"),c=i==null?void 0:i.closest(".bd-card");r==null||r.classList.add("loading"),c==null||c.classList.add("loading");const x=r==null?void 0:r.querySelector(".bd-error"),E=c==null?void 0:c.querySelector(".bd-error");x&&x.remove(),E&&E.remove();let m;try{m=await X(n,C)}catch{m=K(n,C)}const[S,g]=m;s&&(s.textContent=S),i&&(i.textContent=g),r==null||r.classList.remove("loading"),c==null||c.classList.remove("loading");const k=n.trim().length>0;[d,a].forEach(M=>M&&(M.disabled=!k))}async function L(n){try{await navigator.clipboard.writeText(n)}catch{}}function H(n,r){const c=V()?Q(n):G(o,n);b=c,r==="A"&&u&&(u.disabled=!c),r==="B"&&f&&(f.disabled=!c)}p==null||p.addEventListener("click",()=>s&&L(s.textContent||"")),y==null||y.addEventListener("click",()=>i&&L(i.textContent||"")),d==null||d.addEventListener("click",()=>s&&H(s.textContent||"","A")),a==null||a.addEventListener("click",()=>i&&H(i.textContent||"","B")),u==null||u.addEventListener("click",()=>{b==null||b.undo(),u&&(u.disabled=!0)}),f==null||f.addEventListener("click",()=>{b==null||b.undo(),f&&(f.disabled=!0)});const q=e.querySelector(".bd-gauge"),B=e.querySelector(".bd-gauge .needle"),$=Array.from(e.querySelectorAll(".bd-chip")),D={"polite-firm":-35,confident:0,"no-nonsense":85};let C="confident",b=null;const I=n=>{$.forEach(c=>c.classList.toggle("selected",c.dataset.mode===n));const r=D[n]??0;B&&(B.style.transform=`rotate(${r}deg)`),q&&q.classList.toggle("fire-on",n==="no-nonsense"),C=n||"confident",A()};$.forEach(n=>{n.addEventListener("click",()=>I(n.dataset.mode||"confident"))}),I("confident");const h=()=>{const n=t.getBoundingClientRect(),{bottom:r,right:c}=Z(),x=Math.max(260,Math.min(320,window.innerWidth-c-l*2));e.style.maxWidth=`${x}px`;const E=Math.min(e.offsetWidth,x),m=e.offsetHeight,S={top:n.top-l,bottom:window.innerHeight-n.bottom-l-r,left:n.left-l,right:window.innerWidth-n.right-l};let g;if(S.bottom>=m)g=n.bottom+l;else if(S.top>=m)g=n.top-m-l;else{const M=n.bottom+l,z=window.innerHeight-m-l-r;g=Math.max(l,Math.min(M,z))}let k=n.right-E;k=Math.max(l,Math.min(k,window.innerWidth-c-E-l)),e.style.top=`${Math.round(g)}px`,e.style.left=`${Math.round(k)}px`,e.style.visibility="visible"};h();const W=n=>{!e.contains(n.target)&&n.target!==t&&(R(),document.removeEventListener("click",W,!0),window.removeEventListener("scroll",h,!0),window.removeEventListener("resize",h,!0))};document.addEventListener("click",W,!0),window.addEventListener("scroll",h,!0),window.addEventListener("resize",h,!0);const N=n=>{n.key==="Escape"&&(R(),document.removeEventListener("keydown",N,!0),window.removeEventListener("scroll",h,!0),window.removeEventListener("resize",h,!0))};document.addEventListener("keydown",N,!0);const F=Array.from(e.querySelectorAll(".bd-chip, .btn"));let v=0;function T(n){var r;v=Math.max(0,Math.min(n,F.length-1)),(r=F[v])==null||r.focus()}e.addEventListener("keydown",n=>{if(n.key==="ArrowRight"&&(n.preventDefault(),T(v+1)),n.key==="ArrowLeft"&&(n.preventDefault(),T(v-1)),n.key==="Tab"){n.preventDefault();const r=n.shiftKey?-1:1;T(v+r)}if(n.key==="Enter"){const r=F[v];r instanceof HTMLButtonElement&&r.click()}})}function R(){document.querySelectorAll(".bossdial-popover").forEach(t=>t.remove())}function Z(){let t=0,o=0;const e=Array.from(document.body.querySelectorAll("*"));for(const s of e){const i=window.getComputedStyle(s);if(i.position==="fixed"&&i.visibility!=="hidden"&&i.display!=="none"){const d=s.getBoundingClientRect(),a=window.innerHeight-d.top,p=window.innerWidth-d.left;a>0&&d.top>=window.innerHeight-240&&(t=Math.max(t,Math.min(a,240))),p>0&&d.left>=window.innerWidth-240&&(o=Math.max(o,Math.min(p,240)))}}return{bottom:t,right:o}}function U(){return`
  <div class="bd-header">
    <div class="bd-title">Choose your tone</div>
    <div class="bd-badge">MVP</div>
  </div>
  <div class="bd-controls">
    <div class="bd-modes">
      <button data-mode="polite-firm" class="bd-chip pf">Polite Firm</button>
      <button data-mode="confident" class="bd-chip cf">Confident</button>
      <button data-mode="no-nonsense" class="bd-chip nn">No‑Nonsense</button>
    </div>
    <div class="bd-gauge" aria-hidden="true">
      <svg width="140" height="80" viewBox="0 0 140 80" xmlns="http://www.w3.org/2000/svg">
        <!-- Base ring -->
        <path class="ring" d="M20 70 A50 50 0 0 1 120 70" fill="none" stroke="#E5E7EB" stroke-width="10"/>
        <!-- Gradient arc -->
        <defs>
          <linearGradient id="bdgrad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stop-color="#14B8A6"/>
            <stop offset="50%" stop-color="#4F46E5"/>
            <stop offset="100%" stop-color="#F97316"/>
          </linearGradient>
        </defs>
        <path d="M28 70 A42 42 0 0 1 112 70" fill="none" stroke="url(#bdgrad)" stroke-width="10" stroke-linecap="round"/>
        <!-- Fire overlay path (same arc) -->
        <path class="fire" d="M28 70 A42 42 0 0 1 112 70" fill="none" stroke="#F97316" stroke-linecap="round"/>
        <!-- Ticks -->
        <g class="tick">
          <line x1="28" y1="70" x2="38" y2="68"/>
          <line x1="70" y1="62" x2="70" y2="56"/>
          <line x1="112" y1="70" x2="102" y2="68"/>
        </g>
        <!-- Needle -->
        <g class="needle" transform="rotate(0 70 70)">
          <line x1="70" y1="70" x2="70" y2="38" stroke="#111827" stroke-width="5" stroke-linecap="round"/>
          <circle class="cap" cx="70" cy="70" r="6" />
        </g>
      </svg>
    </div>
  </div>
  <div class="bd-options">
    <div class="bd-card">
      <div class="bd-card-title">Option A</div>
      <div class="bd-card-text" data-opt="A-text">Select text in the field to generate rewrites.</div>
      <div class="bd-card-actions">
        <button disabled class="btn secondary" data-opt="A-replace">Replace</button>
        <button class="btn" data-opt="A-copy">Copy</button>
        <button class="btn secondary" data-opt="A-undo" disabled>Undo</button>
      </div>
    </div>
    <div class="bd-card">
      <div class="bd-card-title">Option B</div>
      <div class="bd-card-text" data-opt="B-text">Select text in the field to generate rewrites.</div>
      <div class="bd-card-actions">
        <button disabled class="btn secondary" data-opt="B-replace">Replace</button>
        <button class="btn" data-opt="B-copy">Copy</button>
        <button class="btn secondary" data-opt="B-undo" disabled>Undo</button>
      </div>
    </div>
  </div>
  `}const _="bossdial-fab";function ee(t){te();const o=t.getBoundingClientRect(),e=document.createElement("button");e.className=_,e.type="button",e.setAttribute("aria-label","Rewrite with Boss Dial"),e.innerHTML=ne(),Object.assign(e.style,{position:"fixed",top:`${Math.max(0,o.bottom-36)}px`,left:`${Math.min(window.innerWidth-44,o.right-36)}px`,width:"32px",height:"32px",borderRadius:"16px",border:"1px solid #E5E7EB",background:"#FFFFFF",boxShadow:"0 2px 8px rgba(0,0,0,0.15)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",zIndex:"2147483646"});const s=a=>{a.stopPropagation(),Y({anchorEl:e,targetEl:t})};e.addEventListener("click",s,{passive:!0}),document.body.appendChild(e);const i=()=>{const a=t.getBoundingClientRect();e.style.top=`${Math.max(0,a.bottom-36)}px`,e.style.left=`${Math.min(window.innerWidth-44,a.right-36)}px`},d=new ResizeObserver(i);return d.observe(t),window.addEventListener("scroll",i,!0),()=>{d.disconnect(),window.removeEventListener("scroll",i,!0),e.removeEventListener("click",s),e.remove()}}function te(){document.querySelectorAll(`.${_}`).forEach(t=>t.remove())}function ne(){return`
<svg width="18" height="18" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="64" cy="64" r="44" fill="none" stroke="#E5E7EB" stroke-width="10"/>
  <path d="M28 80 A44 44 0 0 1 100 80" fill="none" stroke="#4F46E5" stroke-width="10" stroke-linecap="round"/>
  <g transform="rotate(-25 64 64)">
    <line x1="64" y1="64" x2="64" y2="30" stroke="#4F46E5" stroke-width="6" stroke-linecap="round"/>
    <circle cx="64" cy="64" r="7" fill="#4F46E5"/>
  </g>
</svg>`}function oe(t){const o=s=>{const i=s.target;i&&O(i)&&t.onFocus(i)};document.addEventListener("focusin",o,!0);const e=document.activeElement;return e&&O(e)&&t.onFocus(e),()=>{document.removeEventListener("focusin",o,!0)}}function O(t){if(t instanceof HTMLTextAreaElement||t instanceof HTMLInputElement&&(t.type==="text"||t.type==="search"||t.type==="email"))return!0;const o=t.getAttribute("contenteditable");return!!(o&&o!=="false")}function ie(){const t=oe({onFocus:o=>ee(o)});window.__bossDialTeardown=t}ie();
