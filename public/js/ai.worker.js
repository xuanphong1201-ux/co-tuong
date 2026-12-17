import {search} from './engine.js'
self.onmessage=({data:{g,level,scale}})=>self.postMessage(search(g,level,scale))
