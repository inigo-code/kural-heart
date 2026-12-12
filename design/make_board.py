"""Builds design/board.html, the numbered board of references, from design/board.tsv.

The pictures live in design/refs/board/ (kept out of git: other designers' work, reference only).
Run from the design folder: python -I make_board.py
"""
import glob
import html
import os

HERE = os.path.dirname(os.path.abspath(__file__))

LOOKS = {
    'paper': ('Paper and ink',
              'Cream or white paper, a serif for reading, black ink with one red or rust mark, thin rules and a lot of '
              'space. The journal as a printed book.'),
    'lamp': ('Lamp at night',
             'Dark brown-black or deep night, the words lit warm like a single lamp: amber, gold and ivory on dark. '
             'Calm and close.'),
    'colour': ('Deep colour',
               'Whole screens in one deep, rich colour (forest green, night blue, oxblood red), light serif type on it, '
               'arches and big colour blocks.'),
    'painted': ('Painted and drawn',
                'A painted scene or a drawing carries the mood: landscapes and skies, line drawings, soft illustration '
                'behind the words.'),
}


def candidates():
    """Dribbble candidates in download order: key '001' -> (shot id, username, likes)."""
    rows = {}
    with open(os.path.join(HERE, 'refs', 'dribbble', 'cand.txt'), encoding='utf-8') as f:
        for i, line in enumerate(f, 1):
            parts = line.split()
            rows['%03d' % i] = (parts[0], parts[2], parts[3])
    return rows


def main():
    cand = candidates()
    cards = {k: [] for k in LOOKS}
    with open(os.path.join(HERE, 'board.tsv'), encoding='utf-8') as f:
        for line in f:
            n, look, src, title, user, likes = (line.rstrip('\n').split('\t') + [''] * 6)[:6]
            if src.startswith('d:'):
                shot, uname, lk = cand[src[2:]]
                link = 'https://dribbble.com/shots/' + shot
                source = 'Dribbble &middot; @%s &middot; %s likes' % (html.escape(uname), html.escape(lk))
            elif src.startswith('p:'):
                link = 'https://play.google.com/store/apps/details?id=' + user
                source = 'Google Play &middot; ' + html.escape(user)
            else:
                link = 'https://uizze.com/packs/1b8e6565-16f6-4eb1-9a58-7700ac2ac551'
                source = 'Uizze &middot; Medito (iOS)'
            full = glob.glob(os.path.join(HERE, 'refs', 'board', '%02d.*' % int(n)))[0]
            cards[look].append((int(n), html.escape(title), source, link, os.path.basename(full)))

    out = []
    for key, (name, about) in LOOKS.items():
        items = cards[key]
        first, last = items[0][0], items[-1][0]
        out.append('<section><header><h2><span>%d&ndash;%d</span> %s</h2><p>%s</p></header><div class="grid">'
                   % (first, last, name, about))
        for n, title, source, link, full in items:
            out.append(
                '<figure id="n%d"><a class="pic" href="refs/board/%s" data-full="refs/board/%s">'
                '<img loading="lazy" src="refs/board/t/%02d.jpg" alt="%s"></a>'
                '<b class="num">%d</b><figcaption><strong>%s</strong><a href="%s" target="_blank" rel="noopener">%s</a>'
                '</figcaption></figure>' % (n, full, full, n, title, n, title, link, source))
        out.append('</div></section>')

    page = TEMPLATE.replace('{{SECTIONS}}', '\n'.join(out))
    with open(os.path.join(HERE, 'board.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('board.html written')


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kural Heart: the board of 36</title>
<style>
  :root { color-scheme: light; --ink:#1b1b1b; --mid:#5d5d5d; --line:#dedbd5; --bg:#f4f3f0; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink);
         font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .top { max-width: 1480px; margin: 0 auto; padding: 40px 28px 8px; display: grid;
         grid-template-columns: minmax(0, 1fr) 220px; gap: 32px; align-items: start; }
  h1 { font-size: 34px; line-height: 1.15; margin: 0 0 12px; letter-spacing: -0.01em; }
  .top p { margin: 0 0 10px; max-width: 70ch; color: #333; }
  .problem { border-left: 3px solid var(--ink); padding: 4px 0 4px 14px; font-weight: 600; }
  .rules { font-size: 14px; color: var(--mid); }
  .now { margin: 0; text-align: center; font-size: 13px; color: var(--mid); }
  .now img { width: 100%; border-radius: 12px; border: 1px solid var(--line); display: block; margin-bottom: 6px; }
  section { max-width: 1480px; margin: 0 auto; padding: 28px 28px 8px; }
  section header { position: sticky; top: 0; z-index: 2; background: var(--bg); padding: 12px 0 10px;
                   border-bottom: 1px solid var(--line); margin-bottom: 18px; }
  h2 { margin: 0; font-size: 24px; }
  h2 span { font-variant-numeric: tabular-nums; color: var(--mid); font-weight: 500; margin-right: 6px; }
  section header p { margin: 2px 0 0; color: var(--mid); max-width: 90ch; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 22px; }
  figure { margin: 0; position: relative; background: #fff; border: 1px solid var(--line); border-radius: 14px;
           overflow: hidden; }
  .pic { display: block; aspect-ratio: 4 / 3; background: #e9e7e2; cursor: zoom-in; }
  .pic img { width: 100%; height: 100%; object-fit: contain; display: block; }
  .num { position: absolute; top: 10px; left: 10px; min-width: 52px; height: 52px; padding: 0 10px;
         border-radius: 26px; background: #111; color: #fff; font-size: 26px; font-weight: 700;
         display: flex; align-items: center; justify-content: center; font-variant-numeric: tabular-nums;
         box-shadow: 0 1px 0 rgba(255,255,255,.4); }
  figcaption { padding: 10px 14px 12px; font-size: 14px; display: grid; gap: 2px; }
  figcaption strong { font-weight: 600; }
  figcaption a { color: var(--mid); text-decoration: none; }
  figcaption a:hover { text-decoration: underline; }
  .ask { max-width: 1480px; margin: 20px auto 80px; padding: 24px 28px; }
  .ask div { background: #111; color: #fff; border-radius: 16px; padding: 24px 28px; font-size: 20px; }
  .ask small { display: block; color: #bbb; font-size: 14px; margin-top: 8px; }
  #box { position: fixed; inset: 0; background: rgba(10,10,10,.92); display: none; align-items: center;
         justify-content: center; z-index: 9; cursor: zoom-out; padding: 20px; }
  #box.on { display: flex; }
  #box img { max-width: 100%; max-height: 100%; object-fit: contain; }
  #box b { position: absolute; top: 18px; left: 22px; color: #fff; font-size: 40px; }
  @media (max-width: 760px) { .top { grid-template-columns: 1fr; } .now { max-width: 220px; } }
</style>
</head>
<body>
<div class="top">
  <div>
    <h1>Kural Heart: 36 designs, four looks</h1>
    <p class="problem">The problem: Kural Heart looks like a tidy cream journal template. The Thirukkural and its Tamil
      voice sit inside a common card-and-serif app instead of giving the app its look.</p>
    <p>Narrowed from about 560 references: 440 Dribbble shots from 13 searches (journal, diary, reflection, daily quote,
      poetry, Bible, Quran, meditation, stoic, Tamil, Indian), about 200 Google Play apps (Thirukkural, Tamil, journal,
      Gita and quote apps) and Uizze. Mobbin was not connected; Threads needs your own sign-in.</p>
    <p class="rules">Judge the app screens, not the poster around the phone. Whatever you pick, these stay: Valluvar in
      white with the gold border and no religious mark, couplets left-aligned on two lines, heart red only for hearts, a
      journal that looks like a journal, Tamil touches kept light. The religious apps here are for their colour, type
      and layout only, never their symbols.</p>
    <p class="rules">Click a picture to see it full size; the line under it opens the original.</p>
  </div>
  <figure class="now"><img src="refs/board/t/now.jpg" alt="Kural Heart today">Kural Heart today, for comparison</figure>
</div>
{{SECTIONS}}
<div class="ask"><div>Which numbers do you like, and what is it about them: the colour, the type, the layout or the mood?
  <small>Answer with a list of numbers, such as 3, 7, 12, 30. Picks from different groups are normal: the look comes
  from what your picks share.</small></div></div>
<div id="box"><b></b><img alt=""></div>
<script>
  const box = document.getElementById('box');
  document.querySelectorAll('.pic').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    box.querySelector('img').src = a.dataset.full;
    box.querySelector('b').textContent = a.parentElement.querySelector('.num').textContent;
    box.classList.add('on');
  }));
  box.addEventListener('click', () => box.classList.remove('on'));
  addEventListener('keydown', e => { if (e.key === 'Escape') box.classList.remove('on'); });
</script>
</body>
</html>
"""

if __name__ == '__main__':
    main()
