"""Build the bundled Android entry point without changing the browser preview."""
from pathlib import Path

root = Path(__file__).resolve().parent.parent
html = (root / 'design.html').read_text()
# Keep hidden preview nodes in the DOM because the existing renderer binds to them.
# Android supplies its own status/navigation bars; show just the application UI.
native_css = '''
<style id="android-shell-style">
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#fff}
.workspace{display:block;width:100%;max-width:none;min-height:0;height:100%;padding:0;margin:0}
.editorial,.inspector,.mobile-tools,.status-bar,.home-indicator{display:none!important}
.device{width:100%;max-width:none;height:100%;min-height:0;margin:0;border:0;border-radius:0;box-shadow:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
</style>
'''
html = html.replace('</head>', native_css + '</head>', 1)
html = html.replace('<title>TurtleSign — Interactive design</title>', '<title>TurtleSign</title>', 1)
folder = root / 'www'
folder.mkdir(exist_ok=True)
(folder / 'index.html').write_text(html)
print('Android web assets built: www/index.html')
