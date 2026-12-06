// A remote portrait may move while the speaker's profile remains useful.
for (const image of document.querySelectorAll('.member-photo')) {
  image.addEventListener('error', () => { image.hidden = true; });
  if (image.complete && image.naturalWidth === 0) image.hidden = true;
}
