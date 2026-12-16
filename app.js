const $ = selector => document.querySelector(selector);
const dialog = $('dialog'), form = $('form'), menu = $('#menu');
function toggleMenu(show) {
  menu.classList.toggle('open', show);
  $('#burger').setAttribute('aria-expanded',String(show));
}
document.addEventListener('click', event => {
  toggleMenu(event.target.closest('#burger') && !menu.classList.contains('open') ? true : false);
  const start = event.target.closest('[data-start]');
  if(start){
    if(start.dataset.start) $('#type').selectedIndex = Number(start.dataset.start);
    $('output').textContent = '';
    dialog.showModal();
  }
  if(event.target.closest('#close') || event.target === dialog && !dialog.matches(':hover')) dialog.close();
});
document.addEventListener('keydown', e => { if(e.key==='Escape') toggleMenu(false) });
const heroes = $('#heroes'), statusLine = $('output'), save = $('form .primary');
const cards = () => [...heroes.children];
const refresh = () => {
  statusLine.textContent = '';
  cards().forEach((card,i) => card.querySelector('legend').textContent = 'Герой '+(i+1));
};
function addHero(){
  const card = $('#heroCard').content.firstElementChild.cloneNode(true);
  heroes.append(card);
  const get = selector => card.querySelector(selector);
  const picker = get('[type=file]'), error = get('.error');
  card.photos = [];
  get('.remove').onclick = () => {
    card.photos.forEach(photo => URL.revokeObjectURL(photo.url));
    card.remove();
    refresh();
  };
  picker.onchange = async () => {
    const files = Array.from(picker.files);
    picker.value = '';
    picker.disabled = true;
    error.textContent = '';
    refresh();
    for(const file of files){
      if(card.photos.length >= 5){
        error.textContent = 'Поместились только пять снимков. Удалите лишние, чтобы заменить их.';
        break;
      }
      const ext = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif'}[file.type];
      if(!ext || file.size > 15*1024*1024){
        error.textContent = 'Не все файлы добавлены. Выберите фото JPG, PNG или WebP до 15 МБ.';
        continue;
      }
      const url = URL.createObjectURL(file), img = new Image();
      img.src = url;
      try { await img.decode(); }
      catch {
        URL.revokeObjectURL(url);
        error.textContent = 'Не удалось прочитать снимок. Попробуйте сохранить его в JPG или PNG.';
        continue;
      }
      if(!card.isConnected){ URL.revokeObjectURL(url); break; }
      const photo = {file,url,ext};
      card.photos.push(photo);
      const frame = document.createElement('figure'), remove = document.createElement('button');
      img.alt = file.name;
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label','Удалить фото '+file.name);
      remove.onclick = () => {
        card.photos.splice(card.photos.indexOf(photo),1);
        frame.remove();
        URL.revokeObjectURL(url);
        get('.upload').hidden = false;
        error.textContent = '';
        refresh();
      };
      frame.append(img,remove);
      get('.photos').append(frame);
    }
    get('.upload').hidden = card.photos.length === 5;
    picker.disabled = false;
  };
  refresh();
  return card;
}
addHero();
$('#addHero').onclick = () => addHero().querySelector('.name').focus();
form.oninput = () => statusLine.textContent = '';
form.onsubmit = async event => {
  event.preventDefault();
  const cast = [];
  for(const [index,card] of cards().entries()){
    const name = card.querySelector('.name');
    if(!name.value.trim()){ name.value=''; name.reportValidity(); return; }
    if(card.querySelector('[type=file]').disabled){ statusLine.textContent='Дождитесь загрузки фотографий.'; return; }
    if(!card.photos.length){
      card.querySelector('.error').textContent='Добавьте хотя бы один портрет этого героя.';
      card.querySelector('[type=file]').focus();
      return;
    }
    const id = 'hero-'+(index+1);
    cast.push({id,name:name.value.trim(),details:card.querySelector('.notes').value.trim(),
      photos:card.photos.map(({file,ext},i)=>({file,path:id+'/photo-'+(i+1)+'.'+ext}))});
  }
  const story = [...form.querySelectorAll(':scope > label')].map(label => label.firstChild.textContent+'\n'+label.lastChild.value.trim()).join('\n\n');
  const brief = story+'\n\n'+cast.map(h=>[h.id+' — '+h.name,h.details,...h.photos.map(p=>p.path)].filter(Boolean).join('\n')).join('\n\n');
  const prompt = 'Создай игру на 20–30 минут по анкете ниже. Если формат не выбран, сначала уточни его. Используй приложенные фото как визуальные образцы. Для каждого героя используй только снимки из его папки. Если изображения недоступны, запроси их до начала работы. Сначала сделай лист персонажей в выбранном стиле и дождись подтверждения сходства. Сохраняй черты лица, причёску, пропорции и особые приметы каждого героя во всех сценах. Затем предложи последовательность сцен, диалоги и действия игрока.\n\n'+brief;
  form.inert = true;
  save.textContent = 'Собираем архив…';
  try {
    const files = {'brief.txt':fflate.strToU8('\ufeff'+brief),'prompt.txt':fflate.strToU8('\ufeff'+prompt)};
    for(const hero of cast) for(const {path,file} of hero.photos) files[path]=new Uint8Array(await file.arrayBuffer());
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([fflate.zipSync(files,{level:0})],{type:'application/zip'}));
    link.download = 'SeivMoment-order.zip';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    statusLine.textContent = 'Архив подготовлен. Проверьте загрузки браузера. Фотографии не отправлялись в студию.';
  } catch {
    statusLine.textContent = 'Не получилось собрать архив. Попробуйте добавить фотографии меньшего размера.';
  } finally {
    form.inert = false;
    save.textContent = 'Скачать анкету с фото';
    statusLine.scrollIntoView({block:'nearest'});
  }
};
let audio, timer;
const sound = $('#sound');
sound.onclick = () => {
  if(audio){
    clearInterval(timer);
    audio.close();
    audio = null;
  } else {
    audio = new AudioContext();
    let step = 0;
    const chords = [[48,55,64,67],[43,55,62,71],[45,52,60,67],[41,53,60,69]];
    const tick = () => {
      const chord = chords[Math.floor(step/8)%4];
      const note = chord[[0,1,2,3,1,2,3,2][step%8]];
      const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
      osc.type = 'triangle';
      osc.frequency.value = 440*2**((note-69)/12);
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(.065,now+.03);
      gain.gain.exponentialRampToValueAtTime(.0001,now+1.9);
      osc.connect(gain).connect(audio.destination);
      osc.start(); osc.stop(now+2); step++;
    };
    tick(); timer = setInterval(tick,360);
  }
  sound.setAttribute('aria-pressed',String(!!audio));
  sound.title = audio ? 'Выключить музыку' : 'Включить музыку';
  sound.setAttribute('aria-label',sound.title);
  $('#waves').setAttribute('d',audio?'M16 9q3 3 0 6m3-9q6 6 0 12':'m16 10 5 5m0-5-5 5');
};
