import { SlideshowSelectEvent } from '@theme/events';

/**
 * A custom element that renders always-visible pagination dots for the closest
 * product card gallery slideshow.
 *
 * The dot buttons are built with JavaScript instead of Liquid so the number of
 * dots always matches the number of visible slides. Variant-specific media can
 * be hidden by the slideshow, and the dots follow along automatically.
 *
 * The component integrates with the theme's slideshow component:
 * - The active dot syncs through the `slideshow:select` event.
 * - Clicks use the `on:click="/select/<index>"` action syntax, the same
 *   mechanism the built-in slideshow controls use.
 *
 * @example
 * <card-gallery-dots>
 *   <ol class="card-gallery-dots__list" data-slide-status-template="Slide __index__ of __count__"></ol>
 * </card-gallery-dots>
 */
export class CardGalleryDots extends HTMLElement {
  /** @type {import('slideshow').Slideshow | HTMLElement | null} */
  #slideshow = null;

  /** @type {MutationObserver | null} */
  #observer = null;

  /**
   * Handles the slideshow select event and syncs the active dot.
   * @param {Event} event
   */
  #handleSelect = (event) => {
    const index = /** @type {any} */ (event).detail?.index;

    this.#updateActiveDot(Number.isInteger(index) ? index : undefined);
  };

  connectedCallback() {
    this.#slideshow = this.closest('slideshow-component');

    if (!this.#slideshow) {
      this.hidden = true;
      return;
    }

    this.#render();

    this.#slideshow.addEventListener(SlideshowSelectEvent.eventName, this.#handleSelect);

    const scroller = this.#slideshow.querySelector('slideshow-slides');

    if (scroller) {
      this.#observer = new MutationObserver(() => this.#render());
      this.#observer.observe(scroller, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['hidden', 'reveal'],
      });
    }
  }

  disconnectedCallback() {
    this.#slideshow?.removeEventListener(SlideshowSelectEvent.eventName, this.#handleSelect);
    this.#observer?.disconnect();
    this.#observer = null;
  }

  /**
   * The visible slides of the card gallery slideshow. Mirrors the
   * `Slideshow.slides` getter: hidden slides are excluded unless they are
   * temporarily revealed (variant preview).
   * @returns {HTMLElement[]}
   */
  get #visibleSlides() {
    const scroller = this.#slideshow?.querySelector('slideshow-slides');

    if (!scroller) return [];

    return [...scroller.children].filter(
      (slide) =>
        slide instanceof HTMLElement && (!slide.hasAttribute('hidden') || slide.hasAttribute('reveal'))
    );
  }

  /**
   * Rebuilds the dot buttons to match the visible slides.
   */
  #render() {
    const list = this.querySelector('.card-gallery-dots__list');

    if (!list) return;

    const slides = this.#visibleSlides;
    const count = slides.length;

    this.dataset.count = `${count}`;
    this.toggleAttribute('data-compact', count > 6);

    if (count < 2) {
      this.hidden = true;
      list.replaceChildren();
      return;
    }

    const template = list.getAttribute('data-slide-status-template') ?? '';
    const current = Number.isInteger(/** @type {any} */ (this.#slideshow)?.current)
      ? /** @type {any} */ (this.#slideshow).current
      : 0;

    const items = slides.map((_, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'card-gallery-dots__button';
      button.setAttribute('on:click', `/select/${index}`);
      button.setAttribute('aria-selected', `${index === current}`);
      button.setAttribute(
        'aria-label',
        template.replaceAll('__index__', `${index + 1}`).replaceAll('__count__', `${count}`)
      );
      item.appendChild(button);

      return item;
    });

    this.hidden = false;
    list.replaceChildren(...items);
  }

  /**
   * Updates the active state of the dot buttons.
   * @param {number} [index] The index of the selected slide, defaults to the slideshow's current index.
   */
  #updateActiveDot(index) {
    const current = Number.isInteger(index)
      ? index
      : Number.isInteger(/** @type {any} */ (this.#slideshow)?.current)
        ? /** @type {any} */ (this.#slideshow).current
        : 0;

    this.querySelectorAll('.card-gallery-dots__button').forEach((button, i) => {
      button.setAttribute('aria-selected', `${i === current}`);
    });
  }
}

if (!customElements.get('card-gallery-dots')) {
  customElements.define('card-gallery-dots', CardGalleryDots);
}
