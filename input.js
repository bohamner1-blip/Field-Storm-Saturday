// One switch for how the game is held. A computer plays with WASD or the arrows, and the mouse. A phone or tablet plays with taps and swipes. Never both.
const IN = (() => {
  const q = typeof matchMedia !== "undefined" ? matchMedia("(hover: hover) and (pointer: fine)") : null,
    WASD = { w: "ArrowUp", a: "ArrowLeft", s: "ArrowDown", d: "ArrowRight" };
  return {
    get pc() {
      return !!(q && q.matches);
    },
    // the direction a key means, or nothing at all on a phone and for every other key
    key(k) {
      if (!this.pc) return "";
      const v = WASD[k.toLowerCase()] || k;
      return /^Arrow(Up|Down|Left|Right)$/.test(v) ? v : "";
    },
    // may this press or drag play the game?
    hand(e) {
      return this.pc ? e.pointerType !== "touch" : e.pointerType !== "mouse";
    },
    // instructions in the words of whatever he is holding
    say(t) {
      if (!t || !this.pc) return t || "";
      return t
        .replace(/\bTap\b/g, "Click").replace(/\btap\b/g, "click").replace(/\bTaps\b/g, "Clicks").replace(/\btaps\b/g, "clicks").replace(/\b([Tt])apping\b/g, (m, a) => (a === "T" ? "Clicking" : "clicking"))
        .replace(/\bPress him, let go to throw\b/g, "Click him to throw");
    },
  };
})();
