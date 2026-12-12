const filterMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const filters = document.querySelectorAll("[data-filter]");
for (const button of filters) {
  button.addEventListener("click", () => {
    for (const other of filters) other.setAttribute("aria-pressed", String(other === button));
    for (const card of document.querySelectorAll("[data-category]")) {
      const wasHidden = card.hidden;
      card.hidden = button.dataset.filter !== "All projects" && card.dataset.category !== button.dataset.filter;
      if (wasHidden && !card.hidden && !filterMotionPreference.matches) {
        card.animate([{opacity: .35, transform: "translateY(8px)"}, {opacity: 1, transform: "none"}], {duration: 260});
      }
    }
  });
}

document.querySelector(".project-deck")?.addEventListener("click", event => {
  if (event.target.closest('a[href*="#"]')) document.querySelector('[data-filter="All projects"]').click();
});
