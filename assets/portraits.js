for (const image of document.querySelectorAll('.speaker-photo')) {
  function useFallback() {
    if (image.getAttribute('src') !== image.dataset.fallback) {
      image.src = image.dataset.fallback;
    }
  }
  image.addEventListener('error', useFallback, { once: true });
  if (image.complete && image.naturalWidth === 0) useFallback();
}
