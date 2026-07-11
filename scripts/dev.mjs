import {spawn,spawnSync} from "node:child_process";
import {existsSync,readFileSync} from "node:fs";
import path from "node:path";

const root=process.cwd();
const python=process.platform==="win32"
  ? path.join(root,"backend",".venv","Scripts","python.exe")
  : path.join(root,"backend",".venv","bin","python");
if(!existsSync(python)){
  console.log("Preparing the local Python environment (first run only)…");
  const configuredPython=process.env.LEARNSPACE_PYTHON?.trim();
  const bootstrapPython=configuredPython
    ? configuredPython.split(/\s+/)
    : [process.platform==="win32"?"python":"python3"];
  let result=spawnSync(bootstrapPython[0],[...bootstrapPython.slice(1),"-m","venv",path.join("backend",".venv")],{stdio:"inherit"});
  if(result.status!==0)process.exit(result.status??1);
  result=spawnSync(python,["-m","pip","install","-e","backend[dev]"],{stdio:"inherit"});
  if(result.status!==0)process.exit(result.status??1);
}
const localEnv={};const envPath=path.join(root,".env.local");
if(existsSync(envPath))for(const line of readFileSync(envPath,"utf8").split(/\r?\n/)){const split=line.indexOf("=");if(split>0&&!line.trim().startsWith("#"))localEnv[line.slice(0,split).trim()]=line.slice(split+1).trim()}
const env={...process.env,...localEnv,DATABASE_URL:"sqlite+aiosqlite:///./learnspace.db",INLINE_JOBS:"true",FRONTEND_URL:"http://localhost:3000",SESSION_SECRET:localEnv.SESSION_SECRET||process.env.SESSION_SECRET||"local-development-secret-that-is-long-enough",PYTHONUNBUFFERED:"1"};
console.log("Starting LearnSpace at http://localhost:3000 …");
const bootstrap=spawnSync(python,["-m","app.bootstrap"],{cwd:path.join(root,"backend"),env,stdio:"inherit"});
if(bootstrap.status!==0)process.exit(bootstrap.status??1);
const api=spawn(python,["-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000","--reload"],{cwd:path.join(root,"backend"),env,stdio:"inherit"});
const web=spawn(process.platform==="win32"?"npm.cmd":"npm",["run","dev"],{cwd:root,env,stdio:"inherit",shell:process.platform==="win32"});
let closing=false;
function close(code=0){if(closing)return;closing=true;api.kill();web.kill();setTimeout(()=>process.exit(code),250)}
process.on("SIGINT",()=>close());process.on("SIGTERM",()=>close());
api.on("exit",code=>{if(!closing)close(code??1)});web.on("exit",code=>{if(!closing)close(code??1)});
