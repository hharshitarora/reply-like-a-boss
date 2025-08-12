function l({anchorRect:t,targetEl:o}){d();const e=document.createElement("div");e.className="bossdial-popover",Object.assign(e.style,{position:"fixed",top:`${t.bottom+8}px`,left:`${Math.min(window.innerWidth-320,t.right-280)}px`,width:"280px",background:"#FFFFFF",border:"1px solid #E5E7EB",borderRadius:"12px",boxShadow:"0 12px 28px rgba(0,0,0,0.14)",padding:"12px",zIndex:"2147483647"}),e.innerHTML=p(),document.body.appendChild(e);const i=n=>{e.contains(n.target)||(d(),document.removeEventListener("click",i,!0))};document.addEventListener("click",i,!0)}function d(){document.querySelectorAll(".bossdial-popover").forEach(t=>t.remove())}function p(){return`
  <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px">
    <div style="font-weight:600; color:#111827">Choose your tone</div>
    <div style="margin-left:auto; font-size:12px; color:#6B7280">MVP</div>
  </div>
  <div style="display:flex; gap:8px; margin-bottom:12px">
    <button data-mode="polite-firm" class="mode-chip" style="background:#14B8A6; color:#062925;">Polite Firm</button>
    <button data-mode="confident" class="mode-chip" style="background:#4F46E5; color:#EEF2FF;">Confident</button>
    <button data-mode="no-nonsense" class="mode-chip" style="background:#F97316; color:#1F2937;">No‑Nonsense</button>
  </div>
  <div class="options" style="display:grid; gap:8px">
    <div class="card" style="border:1px solid #E5E7EB; border-radius:10px; padding:10px">
      <div style="font-weight:600; color:#111827; margin-bottom:6px">Option A</div>
      <div style="color:#374151; font-size:14px">Select text in the field to generate rewrites.</div>
      <div style="display:flex; gap:8px; margin-top:8px">
        <button disabled class="btn">Replace</button>
        <button class="btn">Copy</button>
      </div>
    </div>
    <div class="card" style="border:1px solid #E5E7EB; border-radius:10px; padding:10px">
      <div style="font-weight:600; color:#111827; margin-bottom:6px">Option B</div>
      <div style="color:#374151; font-size:14px">Select text in the field to generate rewrites.</div>
      <div style="display:flex; gap:8px; margin-top:8px">
        <button disabled class="btn">Replace</button>
        <button class="btn">Copy</button>
      </div>
    </div>
  </div>
  `}const a="bossdial-fab";function u(t){b();const o=t.getBoundingClientRect(),e=document.createElement("button");e.className=a,e.type="button",e.setAttribute("aria-label","Rewrite with Boss Dial"),e.innerHTML=x(),Object.assign(e.style,{position:"fixed",top:`${Math.max(0,o.bottom-36)}px`,left:`${Math.min(window.innerWidth-44,o.right-36)}px`,width:"32px",height:"32px",borderRadius:"16px",border:"1px solid #E5E7EB",background:"#FFFFFF",boxShadow:"0 2px 8px rgba(0,0,0,0.15)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",zIndex:"2147483646"});const i=r=>{r.stopPropagation(),l({anchorRect:e.getBoundingClientRect(),targetEl:t})};e.addEventListener("click",i,{passive:!0}),document.body.appendChild(e);const n=()=>{const r=t.getBoundingClientRect();e.style.top=`${Math.max(0,r.bottom-36)}px`,e.style.left=`${Math.min(window.innerWidth-44,r.right-36)}px`},s=new ResizeObserver(n);return s.observe(t),window.addEventListener("scroll",n,!0),()=>{s.disconnect(),window.removeEventListener("scroll",n,!0),e.removeEventListener("click",i),e.remove()}}function b(){document.querySelectorAll(`.${a}`).forEach(t=>t.remove())}function x(){return`
<svg width="18" height="18" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="64" cy="64" r="44" fill="none" stroke="#E5E7EB" stroke-width="10"/>
  <path d="M28 80 A44 44 0 0 1 100 80" fill="none" stroke="#4F46E5" stroke-width="10" stroke-linecap="round"/>
  <g transform="rotate(-25 64 64)">
    <line x1="64" y1="64" x2="64" y2="30" stroke="#4F46E5" stroke-width="6" stroke-linecap="round"/>
    <circle cx="64" cy="64" r="7" fill="#4F46E5"/>
  </g>
</svg>`}function m(t){const o=i=>{const n=i.target;n&&c(n)&&t.onFocus(n)};document.addEventListener("focusin",o,!0);const e=document.activeElement;return e&&c(e)&&t.onFocus(e),()=>{document.removeEventListener("focusin",o,!0)}}function c(t){if(t instanceof HTMLTextAreaElement||t instanceof HTMLInputElement&&(t.type==="text"||t.type==="search"||t.type==="email"))return!0;const o=t.getAttribute("contenteditable");return!!(o&&o!=="false")}function v(){const t=m({onFocus:o=>u(o)});window.__bossDialTeardown=t}v();
