'use strict';
const $ = id => document.getElementById(id);
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const say = text => { $('status').textContent = text; };
let fileUrl = '';

const readPhoto = file => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(r.result);
  r.onerror = () => fail(new Error(`Não foi possível ler a foto ${file.name}.`));
  r.readAsDataURL(file);
});

$('editor').addEventListener('submit', async event => {
  event.preventDefault();
  const files = [...$('files').files];
  const problem =
    files.length > 10 ? 'Escolha no máximo 10 fotos.' :
    files.some(f => !TYPES.includes(f.type)) ? 'Use apenas fotos JPG, PNG ou WebP.' :
    files.some(f => f.size > 5 * 1024 * 1024) ? 'Cada foto pode ter no máximo 5 MB.' :
    !['sender', 'recipient', 'message'].every(id => $(id).value.trim()) ? 'Preencha os nomes e a declaração.' : '';
  if (problem) return alert(problem);

  let photos;
  try { photos = await Promise.all(files.map(readPhoto)); }
  catch (error) { return alert(error.message); }

  $('names').textContent = `${$('sender').value.trim()} ♥ ${$('recipient').value.trim()}`;
  $('dateText').textContent = $('date').value.split('-').reverse().join('/');
  $('letter').textContent = $('message').value.trim();
  $('photos').replaceChildren(...photos.map((src, i) => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = `Foto ${i + 1}`;
    return img;
  }));
  $('gift').hidden = $('actions').hidden = false;
  $('fallback').hidden = true;
  say('Presente criado.');
  $('gift').scrollIntoView();
});

$('mail').addEventListener('click', async () => {
  const email = $('email');
  if (!email.checkValidity()) return say('Confira o e-mail digitado.');
  const subject = encodeURIComponent('Um presente para você ♥');
  let body = encodeURIComponent(`${$('letter').textContent}\n\nCom amor, ${$('sender').value.trim()}`);
  if (body.length > 1800) {
    try {
      await navigator.clipboard.writeText($('letter').textContent);
      body = '';
      say('A carta é longa e foi copiada. Cole no corpo do e-mail.');
    } catch {
      return say('A carta é longa demais para preencher o e-mail. Baixe o presente e anexe o arquivo.');
    }
  } else say('Abrindo o seu aplicativo de e-mail. Confira e envie por lá.');
  location.href = `mailto:${encodeURIComponent(email.value)}?subject=${subject}&body=${body}`;
});

$('pdf').addEventListener('click', () => window.print());

$('download').addEventListener('click', () => {
  const css = 'body{font:18px/1.6 Georgia,serif;background:#f7eef3;color:#35122b;text-align:center;max-width:36rem;margin:auto;padding:20px}img{max-width:100%;border-radius:10px;margin:5px 0}.heart{font-size:80px;color:#a3124f}.letter{white-space:pre-wrap;text-align:left;overflow-wrap:anywhere}';
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>Um presente para você</title><style>${css}</style></head><body>${$('gift').innerHTML}</body></html>`;
  URL.revokeObjectURL(fileUrl);
  fileUrl = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const link = $('fallback');
  link.href = fileUrl;
  link.hidden = false;
  link.click();
  say('Arquivo preparado.');
});

$('clear').addEventListener('click', () => {
  if (!confirm('Apagar o presente e os dados digitados?')) return;
  URL.revokeObjectURL(fileUrl);
  location.reload();
});
