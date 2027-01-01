// Original outline symbols. Keep labels as real text and hide the decorative paths.
const studioPaths={
  folder:'M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10H3z M3 11h18',
  save:'M5 3h12l4 4v14H3V3h2 M7 3v6h9V3 M7 21v-7h10v7',
  export:'M4 14v6h16v-6 M12 3v13 M7 8l5-5 5 5',
  image:'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8h.01',
  book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1z M12 6v14',
  party:'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 20c0-8 14-8 14 0 M17 5a3.5 3.5 0 0 1 0 6.5 M18 15q4 1 4 5',
  bag:'M4 8h16l1 12H3z M8 10V7a4 4 0 0 1 8 0v3 M9 14h6',
  battle:'M12 2 3.5 5v6q0 6 8.5 11 8.5-5 8.5-11V5z M12 7v9 M8 11h8',
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15',
  route:'M6 17a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M18 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M8 19h9a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h9',
  select:'M4 3l16 8-7 2-3 8z',paint:'M9 14 18 3q1-1 2 0l1 1q1 1 0 2L10 16 M10 16c1 5-4 6-8 5 3-1 1-8 7-7z',
  rect:'M4 4h16v16H4z M4 8h16 M8 4v16',
  fill:'M4 2 14 12 M9 5l9 9-7 7H9l-7-7z M3 14h14 M21 15q-4 6 0 6 4 0 0-6',
  zone:'M7 4H3v4 M17 4h4v4 M3 16v4h4 M21 16v4h-4 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  build:'M2 11 12 3l10 8 M5 9v12h14V9 M10 21v-8h4v8',
  start:'M6 22V3 M6 4c7-4 7 4 15 0v10c-8 4-8-4-15 0',
  pick:'M14 7 4 17v3h3L17 10 M13 5l6 6 M16 7l4-4q2 0 1 2l-4 4',
  expand:'M3 9V3h6 M15 3h6v6 M3 15v6h6 M15 21h6v-6',
  shrink:'M9 3v6H3 M21 9h-6V3 M9 21v-6H3 M15 21v-6h6',
  moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M5 19l1-1 M18 6l1-1',
  mail:'M3 5h18v14H3z M3 6l9 7 9-7',pin:'M12 22C-12-3 36-3 12 22Z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  undo:'M9 4 3 10l6 6 M3 10h11q7 0 7 9',redo:'M15 4l6 6-6 6 M21 10H10q-7 0-7 9',
  eye:'M2 12Q12-3 22 12 12 27 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  close:'M5 5l14 14 M19 5 5 19',
  layers:'M12 3 2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  star:'M12 2q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10Z'
};
export const studioIcon=name=>'<svg class="symbol" aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+studioPaths[name]+'"/></svg>';

export function setupWorkbench(){
  const body=document.body,by=id=>document.getElementById(id);
  for(const b of document.querySelectorAll('[data-icon],button[data-tool]')){
    const key=b.dataset.icon||b.dataset.tool;
    b.insertAdjacentHTML('afterbegin',studioIcon(key));
  }
  const preference='jrpg-studio-appearance';
  function tone(dark){
    body.classList.toggle('night',dark);
    by('tone').innerHTML=studioIcon(dark?'sun':'moon');
    const label=dark?'明るい配色にする':'暗い配色にする';
    by('tone').title=label;by('tone').setAttribute('aria-label',label);
  }
  let night=false;
  try{night=localStorage.getItem(preference)==='night'}catch{}
  tone(night);
  by('tone').onclick=()=>{
    const value=!body.classList.contains('night');tone(value);
    try{localStorage.setItem(preference,value?'night':'day')}catch{}
  };
  by('expandMap').onclick=()=>{
    const wide=body.classList.toggle('focusMap');
    const b=by('expandMap');b.title=wide?'編集パネルを戻す':'地図を広く表示';
    b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',wide);
    b.innerHTML=studioIcon(wide?'shrink':'expand');
  };
  for(const b of document.querySelectorAll('[data-dock]'))b.onclick=()=>setDock(b.dataset.dock);
  setDock('project');
}
export function setDock(panel){
  document.body.dataset.panel=panel;
  for(const b of document.querySelectorAll('[data-dock]'))b.setAttribute('aria-pressed',b.dataset.dock===panel);
}
