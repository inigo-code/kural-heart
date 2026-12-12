"""Before/after shots of the app's web preview (kh-web + kh-web-iso running), with headless Edge.

python -I design/fresh/shoot.py <set>   ->  design/fresh/shots/<set>/<screen>-<combo>.png
"""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
SCREENS = {'today': '/', 'kural': '/kural', 'kuralpage': '/kural/622', 'chapter': '/chapter/63', 'write': '/write?kural=622',
           'journal': '/journal', 'journey': '/journey', 'settings': '/settings'}
COMBOS = {'day-en': 'theme=ivory', 'night-ta': 'theme=midnight&ta=1', 'day-en-200': 'theme=ivory&scale=200', 'night-ta-200': 'theme=midnight&ta=1&scale=200'}
H = {'100': 2400, '200': 4200}
out = os.path.join(HERE, 'shots', sys.argv[1]); os.makedirs(out, exist_ok=True)
only = sys.argv[2:] or list(SCREENS)
def one(job):
    i, (name, combo) = job
    path, q = SCREENS[name], COMBOS[combo]
    url = 'http://localhost:8187%s%sshot=1&%s' % (path, '&' if '?' in path else '?', q)
    prof = os.path.join(os.environ['TEMP'], 'kh-shot-%d' % i)
    h = H['200' if combo.endswith('200') else '100']
    f = os.path.join(out, '%s-%s.png' % (name, combo))
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--user-data-dir=' + prof,
                    '--virtual-time-budget=25000', '--window-size=412,%d' % h, '--screenshot=' + f, url], timeout=150,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return f
jobs = list(enumerate([(n, c) for n in only for c in COMBOS]))
with ThreadPoolExecutor(4) as ex:
    for f in ex.map(one, jobs): print(f, os.path.exists(f))
