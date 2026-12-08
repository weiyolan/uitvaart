/* The navbar's hide-on-scroll state, shared through the DOM: a data-nav-hidden attribute on the .artist root.
   Other fixed UI follows it with CSS alone ([data-follow-nav] in artist.css, e.g. the project bar). */
export function setNavHidden(hidden: boolean) {
  document.querySelector(".artist")?.toggleAttribute("data-nav-hidden", hidden);
}
