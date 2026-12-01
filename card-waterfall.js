// Size row spans after the print takes its final column width. Forward grid
// placement keeps the displayed order in step with the sort and tab order.
class CardWaterfall extends HTMLElement {
  connectedCallback() {
    const items = [...this.children];
    if (!items.length) return;
    const layout = () => {
      const style = getComputedStyle(this);
      const row = parseFloat(style.getPropertyValue('--waterfall-row'));
      if (!row) return;
      // An implicit column can briefly survive a resize to a single track.
      // CSS sizes implicit tracks to zero so only real columns count here.
      const tracks = style.gridTemplateColumns.split(/\s+/).filter(track => parseFloat(track) > 0);
      const wide = tracks.length > 1 ? '2' : '1';
      if (this.style.getPropertyValue('--waterfall-wide') !== wide) {
        this.style.setProperty('--waterfall-wide', wide);
      }
      const gap = parseFloat(style.columnGap) || 0;
      const spans = items.map(item => Math.ceil((item.offsetHeight + gap) / row));
      items.forEach((item, i) => {
        const span = 'span ' + spans[i];
        if (item.style.gridRowEnd !== span) item.style.gridRowEnd = span;
      });
      this.setAttribute('data-packed', '');
    };
    layout();
    this.sizes = new ResizeObserver(() => {
      if (this.frame) return;
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        layout();
      });
    });
    // auto-fill can add a column while every single-column tile keeps exactly
    // its previous width, so also respond to the container itself resizing.
    this.sizes.observe(this, {box:'border-box'});
    items.forEach(item => this.sizes.observe(item, {box:'border-box'}));
  }

  disconnectedCallback() {
    this.sizes?.disconnect();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
}

customElements.define('card-waterfall', CardWaterfall);
