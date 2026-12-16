import {readFileSync as read, writeFileSync} from 'node:fs';
const html = read('index.html','utf8')
.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css','utf8')+'</style>')
.replace('<script defer src="assets/fflate.js"></script>',()=>'<script>'+read('assets/fflate.js','utf8')+'</script>')
.replace('<script defer src="app.js"></script>','')
.replace('</body>',()=>'<script>'+read('app.js','utf8')+'</script></body>')
.replace(/assets\/[\w-]+\.(png|woff2)/g,(file,ext)=>'data:'+(ext==='png'?'image/png':'font/woff2')+';base64,'+read(file).toString('base64'))
.replace('</html>',()=>['manrope','unbounded','fflate'].map(name=>'<!-- '+read('assets/'+name+'.txt','utf8')+' -->').join('\n')+'</html>');
writeFileSync('SeivMoment.html',html);
