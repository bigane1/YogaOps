export const REVEAL_STORAGE_KEY = "yogaops-revealed";

export function revealStorageKey(pathname: string, onceKey: string) {
  return `${pathname}:${onceKey}`;
}

export function wasBlockRevealed(key: string): boolean {
  if (!key || typeof window === "undefined") return false;
  try {
    return (sessionStorage.getItem(REVEAL_STORAGE_KEY) ?? "")
      .split("\n")
      .includes(key);
  } catch {
    return false;
  }
}

export function rememberBlockRevealed(key: string) {
  if (!key) return;
  try {
    const current = (sessionStorage.getItem(REVEAL_STORAGE_KEY) ?? "")
      .split("\n")
      .filter(Boolean);
    if (current.includes(key)) return;
    current.push(key);
    sessionStorage.setItem(REVEAL_STORAGE_KEY, current.slice(-200).join("\n"));
  } catch {
    /* navigation privée : l'animation reste limitée à la page affichée */
  }
}

/** Script d'amorçage : cache les blocs seulement si JS tourne, les réaffiche s'il est trop lent, et ne rejoue pas ceux déjà vus. */
export const scrollRevealBootScript = `(function(){try{var arm=document.createElement("style");arm.id="reveal-arm";arm.textContent=".scroll-reveal:not(.scroll-reveal--visible){opacity:0;transform:translateY(2rem);will-change:opacity,transform}";document.head.appendChild(arm);var raw="";try{raw=sessionStorage.getItem("${REVEAL_STORAGE_KEY}")||"";}catch(e){}var keys=raw.split("\\n").filter(Boolean);if(keys.length){var css=keys.map(function(key){var esc=window.CSS&&CSS.escape?CSS.escape(key):key.replace(/["\\\\<>]/g,"");return '[data-reveal="'+esc+'"],[data-reveal="'+esc+'"]>.scroll-reveal{opacity:1!important;transform:none!important;transition:none!important}';}).join("");var style=document.createElement("style");style.setAttribute("data-reveal-restore","1");style.textContent=css;document.head.appendChild(style);}setTimeout(function(){if(document.documentElement.classList.contains("reveal-ready"))return;if(document.getElementById("reveal-fallback"))return;var fb=document.createElement("style");fb.id="reveal-fallback";fb.textContent=".scroll-reveal:not(.scroll-reveal--visible){opacity:1!important;transform:none!important}";document.head.appendChild(fb);},1200);}catch(e){}})();`;
