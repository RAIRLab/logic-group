// Weighted sampling without replacement via independent exponential keys.
// A professor gets 2.5× weight, an M.S. student gets 0.45× weight;
// every archived talk (including co-presentations) increases the base weight.
function speakerWeight(talkCount, role) {
  const base = 1 + Math.max(0, Number(talkCount) || 0);
  const multiplier = /\bprofessor\b/i.test(role) ? 2.5
    : /\b(?:M\.S\.|MS|Master['’]?s)\s+student\b/i.test(role) ? 0.45 : 1;
  return base * multiplier;
}

function weightedSpeakerOrder(cards, random = Math.random) {
  return Array.from(cards, (card) => ({
    card,
    key: -Math.log(Math.max(Number.MIN_VALUE, random())) /
      speakerWeight(card.dataset.talkCount, card.dataset.role)
  })).sort((a, b) => a.key - b.key).map(({ card }) => card);
}

if (typeof document !== 'undefined') {
  const grid = document.querySelector('.speaker-grid');
  if (grid) {
    const order = weightedSpeakerOrder(grid.children);
    grid.append(...order);
    // Keep direct speaker bookmarks usable after reshuffling.
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target && grid.contains(target)) target.scrollIntoView();
    }
  }

  for (const image of document.querySelectorAll('.speaker-photo')) {
    function useFallback() {
      if (image.getAttribute('src') !== image.dataset.fallback) {
        image.src = image.dataset.fallback;
      }
    }
    image.addEventListener('error', useFallback, { once: true });
    if (image.complete && image.naturalWidth === 0) useFallback();
  }
}

if (typeof module !== 'undefined') module.exports = { speakerWeight, weightedSpeakerOrder };
