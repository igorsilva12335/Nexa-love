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
{
  const themes = {
    amor: ['Amor', '#fdf0f4', '#3d0f25', '#b0124c', 'Hoje, amanhã e sempre. ♡', [
      'Com você, até os dias comuns viram lembranças que quero guardar.',
      'Entre tantas pessoas no mundo, meu coração se sente em casa com você.']],
    natal: ['Natal', '#0f3326', '#fff8e7', '#ffd36b', 'Feliz Natal! 🎄', [
      'Neste Natal, meu melhor presente é ter você na minha vida. Feliz Natal!',
      'Que a sua noite seja cheia de paz, abraços e alegria. Você é muito especial para mim.']],
    aniversario: ['Aniversário', '#f1eaff', '#27124d', '#6a27c9', 'Feliz aniversário! 🎂', [
      'Feliz aniversário! Que este novo ciclo traga saúde, sonhos realizados e muitos motivos para sorrir.',
      'Hoje o dia é seu. Obrigado por existir e por deixar a minha vida mais bonita.']],
    anonovo: ['Ano Novo', '#0b1438', '#f4f6ff', '#f5cf5b', 'Feliz Ano Novo! ✨', [
      'Que o novo ano nos traga saúde, paz e muitos momentos juntos. Feliz Ano Novo!',
      'Começar mais um ano com você por perto já é um ótimo sinal. Que venham coisas lindas!']]
  };
  const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const addSelect = title => {
    const label = make('label', title);
    const select = make('select', '');
    label.append(select);
    $('message').parentElement.before(label);
    return select;
  };
  const theme = addSelect('Ocasião e cores');
  const phrase = addSelect('Frase pronta (opcional)');
  const exportStyle = make('style', '');
  $('gift').append(exportStyle);

  Object.entries(themes).forEach(([key, t]) => theme.add(new Option(t[0], key)));

  const apply = () => {
    const [, bg, ink, accent, closing, phrases] = themes[theme.value];
    document.documentElement.dataset.theme = theme.value;
    $('gift').querySelector('p:last-of-type').textContent = closing;
    exportStyle.textContent = `body{background:${bg};color:${ink}}.heart,.logo{color:${accent}}`;
    phrase.replaceChildren(new Option('Escrever a minha', ''), ...phrases.map(p => new Option(p, p)));
  };
  theme.addEventListener('change', apply);
  phrase.addEventListener('change', () => {
    if (phrase.value) $('message').value = phrase.value;
  });
  apply();
}
{
  const label = Object.assign(document.createElement('label'), { textContent: 'Música do Spotify (cole o link)' });
  const input = Object.assign(document.createElement('input'), { type: 'url', placeholder: 'https://open.spotify.com/track/...' });
  const player = document.createElement('div');
  label.append(input);
  document.querySelector('header').append(label, player);
  input.addEventListener('input', () => {
    const found = input.value.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist|album)\/([A-Za-z0-9]+)/);
    if (!found) return player.replaceChildren();
    const frame = document.createElement('iframe');
    Object.assign(frame, { src: `https://open.spotify.com/embed/${found[1]}/${found[2]}`, width: '100%', height: '152', title: 'Player do Spotify' });
    frame.allow = 'encrypted-media';
    frame.setAttribute('frameborder', '0');
    player.replaceChildren(frame);
  });
}
{
  const [theme, phrase] = document.querySelectorAll('select');
  theme.options[0].text = 'Romântico';
  const extra = {
    amor: ['💖 👼 💘', [
      'Se os anjos existem, um deles me apresentou a você.',
      'Você é o meu pensamento mais bonito do dia.',
      'Eu escolheria você em todas as vidas.']],
    natal: ['🎄 🎅 ⭐', [
      'Que a luz do Natal ilumine o seu coração hoje e sempre.',
      'Entre todos os presentes, o seu carinho é o que mais importa.',
      'Desejo a você um Natal cheio de fé, amor e mesa farta.']],
    aniversario: ['🎉 🥳 🎂', [
      'Parabéns! Que não faltem festa, risadas e gente que te ama.',
      'Coloque o chapéu de festa, porque hoje o mundo celebra você!',
      'Que cada vela acesa vire um sonho realizado.']],
    anonovo: ['🎆 🤍 🎇', [
      'Que os fogos desta noite anunciem um ano cheio de conquistas.',
      'Vestido de branco, desejo paz para você e para quem você ama.',
      'Um novo ano, novas chances e o mesmo carinho por você.']]
  };
  const decorate = () => {
    const [icons, phrases] = extra[theme.value];
    document.querySelectorAll('.heart').forEach(el => { el.textContent = icons; });
    phrases.forEach(p => phrase.add(new Option(p, p)));
    if (theme.value === 'anonovo') $('gift').querySelector('style').textContent = 'body{background:#fff;color:#1d2340}.heart,.logo{color:#8a6508}';
  };
  theme.addEventListener('change', decorate);
  decorate();
}
{
  const days = Object.assign(document.createElement('p'), { id: 'days' });
  $('dateText').after(days);

  const fly = (text, x, y, dx, dy, time) => {
    const el = Object.assign(document.createElement('div'), { className: 'fx', textContent: text });
    document.body.append(el);
    el.animate([
      { transform: `translate(${x}px,${y}px)`, opacity: 1 },
      { transform: `translate(${x + dx}px,${y + dy}px)`, opacity: 0 }
    ], { duration: time, fill: 'forwards' }).onfinish = () => el.remove();
  };

  const effects = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const theme = document.documentElement.dataset.theme || 'amor';
    if (theme === 'anonovo') {
      for (let burst = 0; burst < 5; burst++) setTimeout(() => {
        const x = innerWidth * (0.15 + Math.random() * 0.7);
        const y = innerHeight * (0.15 + Math.random() * 0.4);
        const icon = ['✨', '🎆', '⭐', '🎇', '💛'][burst];
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8;
          fly(icon, x, y, Math.cos(a) * 130, Math.sin(a) * 130, 1400);
        }
      }, burst * 600);
      return;
    }
    const icons = { amor: ['❤️', '💖', '💘', '👼'], natal: ['❄️', '⭐', '🎄'], aniversario: ['🎉', '🎊', '🎈', '🥳'] }[theme];
    for (let i = 0; i < 45; i++) setTimeout(() => {
      fly(icons[i % icons.length], Math.random() * innerWidth, -40, Math.random() * 80 - 40, innerHeight + 40, 3500);
    }, i * 90);
  };

  const open = () => {
    const [y, m, d] = $('date').value.split('-').map(Number);
    const now = new Date();
    const total = y ? Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 86400000) : 0;
    days.textContent = total > 0 ? `${total} ${total === 1 ? 'dia' : 'dias'} desde a nossa data especial` : '';

    $('envelope')?.remove();
    const envelope = Object.assign(document.createElement('button'), { id: 'envelope', type: 'button' });
    envelope.append(Object.assign(document.createElement('span'), { textContent: '💌' }), 'Toque para abrir');
    document.body.append(envelope);
    envelope.addEventListener('click', () => {
      envelope.remove();
      $('gift').scrollIntoView();
      effects();
    });
  };

  new MutationObserver(() => {
    if ($('status').textContent === 'Presente criado.') open();
  }).observe($('status'), { childList: true });
}
{
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const label = make('label', { textContent: 'Buscar música' });
  const input = make('input', { type: 'search', placeholder: 'Nome da música ou artista' });
  const button = make('button', { type: 'button', textContent: '🎵 Buscar e ouvir' });
  const list = make('div', {});
  label.append(input);
  document.querySelector('header').append(label, button, list);

  const search = async () => {
    const term = input.value.trim();
    if (!term) return;
    list.textContent = 'Buscando...';
    try {
      const response = await fetch(`https://itunes.apple.com/search?media=music&entity=song&country=BR&limit=5&term=${encodeURIComponent(term)}`);
      const { results } = await response.json();
      list.replaceChildren(...results.filter(r => r.previewUrl).map(r => {
        const item = make('div', {});
        const audio = make('audio', { controls: true, preload: 'none', src: r.previewUrl });
        audio.addEventListener('play', () => list.querySelectorAll('audio').forEach(a => { if (a !== audio) a.pause(); }));
        item.append(
          make('p', { textContent: `${r.trackName} - ${r.artistName}` }),
          audio,
          make('a', { textContent: 'Ouvir completa na Apple Music', href: r.trackViewUrl, target: '_blank', rel: 'noopener' })
        );
        return item;
      }));
      if (!list.children.length) list.textContent = 'Nenhuma música encontrada.';
    } catch {
      list.textContent = 'Não foi possível buscar. Verifique a internet e tente de novo.';
    }
  };
  button.addEventListener('click', search);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
}
