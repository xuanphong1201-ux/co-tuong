import express from 'express'
import {createServer} from 'node:http'
import {Server} from 'socket.io'
import {fileURLToPath} from 'node:url'
import {lobby} from './rooms.js'

const app=express()
app.use(express.static(fileURLToPath(new URL('./public',import.meta.url))))
export const http=createServer(app)
export const io=new Server(http,{maxHttpBufferSize:8192})
const hub=lobby()
io.on('connection',hub.connect)
setInterval(hub.tick,500).unref()
const port=process.env.PORT||3000
http.listen(Number(port),'0.0.0.0',()=>console.log('Cờ Tướng • http://localhost:'+http.address().port))
