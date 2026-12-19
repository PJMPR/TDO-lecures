const codeDialog = document.createElement("dialog");
codeDialog.className = "code-modal";
codeDialog.innerHTML = `<div class="code-modal__frame"><button class="code-modal__close" type="button" aria-label="Zamknij kod">×</button><button class="code-modal__copy" type="button" aria-label="Skopiuj kod">⧉</button><div class="code-modal__eyebrow"></div><h3 class="code-modal__title"></h3><div class="code-modal__body"></div></div>`;
document.body.append(codeDialog);
const closeCode = codeDialog.querySelector(".code-modal__close");
const copyCode = codeDialog.querySelector(".code-modal__copy");
const modalTitle = codeDialog.querySelector(".code-modal__title");
const modalEyebrow = codeDialog.querySelector(".code-modal__eyebrow");
const modalBody = codeDialog.querySelector(".code-modal__body");
let opener = null; let textToCopy = "";
const copy = async (value, button) => { try { await navigator.clipboard.writeText(value); } catch { const t=document.createElement("textarea"); t.value=value; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); } const old=button.textContent; button.textContent="✓"; setTimeout(()=>button.textContent=old,1200); };
const linesText = (lines) => [...lines.querySelectorAll(":scope > li code")].map((x)=>x.textContent).join("\n");
const closeModal = () => { codeDialog.close(); opener?.focus(); };
const showInfo = (button) => { const line=button.closest("li"); opener=button; copyCode.hidden=true; modalEyebrow.textContent=`Linia ${line.querySelector(".line-no")?.textContent||""}`; modalTitle.textContent=line.dataset.infoTitle||"Objaśnienie ustawienia"; const options=line.dataset.options?`<h4>Dostępne warianty</h4><ul>${line.dataset.options.split(";").map((x)=>`<li>${x.trim()}</li>`).join("")}</ul>`:""; modalBody.innerHTML=`<pre class="code-modal__snippet"><code></code></pre><p>${line.dataset.info||""}</p>${options}`; modalBody.querySelector("code").textContent=line.querySelector("code")?.textContent||""; codeDialog.showModal(); closeCode.focus(); };
const expand = (button) => { const demo=button.closest(".code-demo"), lines=demo?.querySelector(".code-lines"); if(!demo||!lines)return; opener=button; copyCode.hidden=false; modalEyebrow.textContent="Kod demonstracyjny"; modalTitle.textContent=demo.dataset.codeTitle||"Kod"; textToCopy=linesText(lines); modalBody.innerHTML=""; const clone=lines.cloneNode(true); clone.classList.add("code-lines--expanded"); modalBody.append(clone); codeDialog.showModal(); closeCode.focus(); };
document.addEventListener("click",(event)=>{ const info=event.target.closest?.(".code-info"), expandButton=event.target.closest?.(".code-expand"); if(info)showInfo(info); if(expandButton)expand(expandButton); });
document.querySelectorAll(".code-demo").forEach((demo)=>{ const expandButton=demo.querySelector(".code-expand"), lines=demo.querySelector(".code-lines"); const copyButton=document.createElement("button"); copyButton.className="code-copy"; copyButton.type="button"; copyButton.textContent="⧉"; copyButton.setAttribute("aria-label","Skopiuj kod"); copyButton.onclick=()=>copy(linesText(lines),copyButton); expandButton?.before(copyButton); });
copyCode.onclick=()=>copy(textToCopy,copyCode); closeCode.onclick=closeModal; codeDialog.addEventListener("click",(e)=>{if(e.target===codeDialog)closeModal()}); codeDialog.addEventListener("cancel",(e)=>{e.preventDefault();closeModal()});

// Zakomentowane szkielety z projektu demo są ćwiczeniami laboratoryjnymi.
// Nie pokazujemy ich podczas tego wykładu.
["Labels — for_each", "Labels — zadanie", "Branch protection"].forEach((title) => {
  document.querySelector(`[data-title="${title}"]`)?.remove();
});

const shortTitles = {
  "Po co Terraform": "Infrastruktura jako kod",
  "Model Terraform": "Konfiguracja i provider",
  "Struktura projektu": "Struktura projektu",
  HCL: "Blok HCL",
  "Wersje i provider": "Przypinamy wersje",
  Zmienne: "Variables: wejście",
  Locals: "Locals: wartości pochodne",
  "Backend i state": "Backend i state",
  Moduły: "Moduły jako interfejs",
  "Resource module": "Resource repozytorium",
  "Graf zależności": "Graf zależności",
  Outputs: "Outputs: wartości wyjściowe",
  "Demo — uruchomienie": "Bezpieczny start demo"
};
document.querySelectorAll(".slide").forEach((slide) => {
  const heading = slide.querySelector("h2");
  if (heading && shortTitles[slide.dataset.title]) heading.textContent = shortTitles[slide.dataset.title];
});

const slides=[...document.querySelectorAll(".slide")], counter=document.querySelector(".slide-number"), progress=document.querySelector(".progress span"), previous=document.querySelector("[data-prev]"), next=document.querySelector("[data-next]");
let current=0; function show(index,hash=true){current=Math.max(0,Math.min(slides.length-1,Math.trunc(Number.isFinite(index)?index:0)));slides.forEach((s,i)=>{s.classList.toggle("active",i===current);s.setAttribute("aria-hidden",i===current?"false":"true")});counter.textContent=`${String(current+1).padStart(2,"0")} / ${String(slides.length).padStart(2,"0")}`;progress.style.width=`${((current+1)/slides.length)*100}%`;document.title=`${slides[current].dataset.title||"Terraform"} · Technologie DevOps`;if(hash)history.replaceState(null,"",`#${current+1}`)}
const move=(n)=>show(current+n); previous.onclick=()=>move(-1); next.onclick=()=>move(1); document.addEventListener("keydown",(e)=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.("input,select,textarea,summary,pre,.presentation-picker,[contenteditable]"))return;if(["ArrowRight","ArrowDown","PageDown"," "].includes(e.key)){e.preventDefault();move(1)}else if(["ArrowLeft","ArrowUp","PageUp"].includes(e.key)){e.preventDefault();move(-1)}else if(e.key==="Home"){e.preventDefault();show(0)}else if(e.key==="End"){e.preventDefault();show(slides.length-1)}else if(e.key.toLowerCase()==="f")document.documentElement.requestFullscreen?.()}); window.onhashchange=()=>show(Number(location.hash.slice(1))-1,false); show(Number(location.hash.slice(1))-1,false);
