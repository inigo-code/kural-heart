"""Renders A.html (through the kh-design server on 8197) to A-day.png, A-night.png and A.png with headless Edge."""
import subprocess, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
prof = os.path.join(os.environ.get('TEMP', HERE), 'kh-design-edge')
name = sys.argv[1] if len(sys.argv) > 1 else 'A'
out = os.path.join(HERE, name + '.png')
subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
                '--user-data-dir=' + prof, '--virtual-time-budget=6000', '--window-size=2480,2400', '--screenshot=' + out,
                'http://127.0.0.1:8197/design/fresh/%s.html' % name], check=True)
print(out)
