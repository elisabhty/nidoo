import json,re
g=open('ci/retour/graine.json').read().strip().replace('</','<\\/')
p='index.html'; s=open(p).read()
s=s.replace('<title>NIDOO</title>','<title>NIDOO</title>\n<script>(function(g){if(!localStorage.getItem("banc")){for(var k in g)localStorage.setItem(k,g[k]);localStorage.setItem("banc","1")}})('+g+')</script>',1)
open(p,'w').write(s)
p='src/lib/majDistance.ts'; s=open(p).read(); a="const BRANCHEE = Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('CapacitorUpdater')"; assert a in s
open(p,'w').write(s.replace(a,'const BRANCHEE = false as boolean'))
