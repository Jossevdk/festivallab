from pathlib import Path
import re,base64
root=Path(__file__).resolve().parent.parent
dist=root/'dist'
s=(dist/'index.html').read_text()
js=next((dist/'assets').glob('index-*.js')).read_text()
css=next((dist/'assets').glob('index-*.css')).read_text()
def font(m):
 p=dist/m.group(1).lstrip('/')
 mime='font/woff2' if p.suffix=='.woff2' else 'font/woff'
 return 'url(data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()+')'
css=re.sub(r'url\(["\']?(/assets/[^)"\']+)["\']?\)',font,css)
s=re.sub(r'<script type="module"[^>]*src="[^"]+"[^>]*></script>',lambda m:'<script type="module">'+js.replace('</script','<\\/script')+'</script>',s)
s=re.sub(r'<link rel="stylesheet"[^>]*>',lambda m:'<style>'+css+'</style>',s)
favicon=base64.b64encode((root/'public/favicon.svg').read_bytes()).decode()
s=s.replace('/favicon.svg','data:image/svg+xml;base64,'+favicon)
(root/'FestivalLab-offline.html').write_text(s)
print('Zelfstandige HTML gemaakt:',len(s),'tekens')
