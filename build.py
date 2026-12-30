'''元のコードから2つの版を作る: docs/ = 単独アプリ、build/claude/ = Claude版'''
import re,shutil,os
s=open('src/index.html',encoding='utf-8').read();r=open('src/rules.js',encoding='utf-8').read()
f='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600&display=swap">'
s=s.replace('/*RULES*/',r)
os.makedirs('build/claude',exist_ok=True);os.makedirs('docs',exist_ok=True)
open('build/claude/index.html','w',encoding='utf-8',newline='\n').write(s.replace('<!--HEAD-->',f))
h='<meta name="theme-color" content="#1240e0"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png"><meta name="apple-mobile-web-app-title" content="家計簿"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; connect-src \'self\' https://gmail.googleapis.com; img-src \'self\' data: blob:; object-src \'none\'; base-uri \'none\'">'
a=re.sub(r'<meta name="claude:search"[^>]*>\n','',s).replace('<!--HEAD-->',h).replace('initial-scale=1"','initial-scale=1,viewport-fit=cover"',1)
open('docs/index.html','w',encoding='utf-8',newline='\n').write(a)
for x in os.listdir('src/app'):shutil.copy('src/app/'+x,'docs/')
