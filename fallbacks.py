# make the reduced-motion and older-graphics copies of the test page
import re
T=open('dist/test.html').read();i=T.find('<script')
for f in ['calm','none','nohdr','noclip']:
    t=open(f'dist/{f}.html').read();k=t.find('<script');s=t[k:t.index('</script>',k)+10]
    assert 'matchMedia' in s or 'getExtension' in s,s[:80]
    open(f'dist/{f}.html','w').write(T[:i]+s+T[i:])
print('fallback copies made')
