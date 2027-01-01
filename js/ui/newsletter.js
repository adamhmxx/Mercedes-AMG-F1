/* Newsletter (prototipe): email dicek lalu pesan sukses muncul. Belum ada backend: email tidak disimpan / dikirim */
export default function newsletter() {
  const form = document.querySelector('.option-6 form');
  if (!form) return;
  const input = form.querySelector('input'), msg = form.querySelector('.nl-msg');
  const say = (text, bad) => { msg.textContent = text; bad ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid'); };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { say(v ? 'Please enter a valid email' : 'Please enter your email', true); input.focus({ preventScroll: true }); return; }
    form.reset(); say('Thank you for joining');
  });
  input.addEventListener('input', () => say(''));
}
