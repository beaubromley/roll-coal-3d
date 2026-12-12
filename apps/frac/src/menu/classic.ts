/** The old computer in your trailer runs the original 2D game. It lives in public/classic/ as one built page;
 *  here it is shown on a monitor, with a QUIT button that is always there. Closing it removes the page, so its sound stops too. */
export function playClassic(done: () => void) {
  const wrap = document.createElement("div"); wrap.id = "classic";
  wrap.innerHTML = `<div class="crt">
      <div class="glass"><iframe title="Floyd the Frac Hand, the 2D original" src="classic/index.html" allow="autoplay; fullscreen"></iframe></div>
      <div class="chin"><b>STANOLIND 2000</b><i></i><button type="button">QUIT COMPUTER</button></div>
    </div>`;
  document.body.appendChild(wrap);
  const frame = wrap.querySelector("iframe")!;
  frame.onload = () => frame.contentWindow?.focus();
  wrap.querySelector("button")!.onclick = () => { wrap.remove(); done(); };
}
