// Idle light is a compositor transform. Only an inspected or hovered card
// needs pointer coordinates. The card's fixed print mask never moves.
if (typeof window !== 'undefined' && window.customElements) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visibility = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries)
      target.toggleAttribute('data-lit', isIntersecting && target.isConnected);
  });

  class PressFoil extends HTMLElement {
    connectedCallback() {
      const holder = this.closest('.st-tile,.st-hand-card,.detailface,.print-tile');
      if (!holder) return;
      const tiltCard=this.closest('.ittf-back-proof .print-tile > .reverse');
      visibility.observe(this);
      // These views already supply both angles. The stationary hand back
      // and individual tiles keep their own pointer response.
      if(holder.matches('.detailface')||(holder.matches('.st-hand-card')&&this.closest('.front')))return;
      this.input = new AbortController();
      const options = {passive: true, signal: this.input.signal};
      holder.addEventListener('pointermove', event => {
        if (!event.isPrimary || reduced.matches || !this.hasAttribute('data-lit')) return;
        this.pointer = {x: event.clientX, y: event.clientY};
        if (this.frame) return;
        this.frame = requestAnimationFrame(() => {
          this.frame = 0;
          // Use the stable tile/inspection area while the print itself tilts.
          const rect = holder.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const axis = (coordinate, origin, length) =>
            Math.max(-1, Math.min(1, (coordinate - origin) / length * 2 - 1));
          const x = axis(this.pointer.x, rect.left, rect.width);
          const y = axis(this.pointer.y, rect.top, rect.height);
          this.style.setProperty('--angle-x', (x * 24).toFixed(2) + '%');
          this.style.setProperty('--angle-y', (y * 18).toFixed(2) + '%');
          if(tiltCard){
            tiltCard.style.setProperty('--vault-pitch',(-y*8).toFixed(2)+'deg');
            tiltCard.style.setProperty('--vault-yaw',(x*11).toFixed(2)+'deg');
          }
        });
      }, options);
      const release = () => {
        cancelAnimationFrame(this.frame);
        this.frame = 0;
        this.style.removeProperty('--angle-x');
        this.style.removeProperty('--angle-y');
        tiltCard?.style.removeProperty('--vault-pitch');
        tiltCard?.style.removeProperty('--vault-yaw');
      };
      holder.addEventListener('pointerleave', release, options);
      holder.addEventListener('pointercancel', release, options);
      holder.addEventListener('pointerup', event => {
        if (event.pointerType !== 'mouse') release();
      }, options);
    }

    disconnectedCallback() {
      visibility.unobserve(this);
      this.input?.abort();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  }
  customElements.define('pack-press-foil', PressFoil);
}
