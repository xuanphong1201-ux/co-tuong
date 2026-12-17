const paths={
 back:'M20 12H4m7-7-7 7 7 7',
 next:'m9 5 7 7-7 7',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 settings:'M10 2h4l.8 2.6 2.3 1.3 2.7-.5 2 3.5-1.9 2v2.2l1.9 2-2 3.5-2.7-.5-2.3 1.3L14 22h-4l-.8-2.6-2.3-1.3-2.7.5-2-3.5 1.9-2v-2.2l-1.9-2 2-3.5 2.7.5 2.3-1.3z M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 hint:'M9 17C9 14 5 13 5 9a7 7 0 0 1 14 0c0 4-4 5-4 8z M10 21h4',
 undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',
 history:'M4 5h2m4 0h10M4 12h2m4 0h10M4 19h2m4 0h10',
 resign:'M5 21V4q4-3 8 0t7 0v10q-4 3-7 0t-8 0',
 new:'M20 5v6h-6m6-1a8 8 0 1 0-2 8',
 emoji:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 6 8 0M9 9h.1M15 9h.1',
 chat:'M8 18l-5 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3z M8 9h8M8 13h5',
 draw:'M4 9h16M4 15h16'
}
export function icon(id,size=22){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.85"><path d="'+paths[id]+'"/></svg>'
}
export const art=i=>'<i class="art" aria-hidden="true" style="--pos:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></i>'
