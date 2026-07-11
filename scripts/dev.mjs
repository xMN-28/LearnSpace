import {spawn,spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {existsSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import path from "node:path";

const root=process.cwd();
const venv=path.join(root,"backend",".venv");
const python=process.platform==="win32"
  ? path.join(venv,"Scripts","python.exe")
  : path.join(venv,"bin","python");
const configuredPython=process.env.LEARNSPACE_PYTHON?.trim();
const bootstrapPython=configuredPython
  ? configuredPython.split(/\s+/)
  : [process.platform==="win32"?"python":"python3"];

const versionCheck=[...bootstrapPython.slice(1),"-c","import sys; raise SystemExit(0 if sys.version_info >= (3, 12) else 1)"];
const systemVersion=spawnSync(bootstrapPython[0],versionCheck,{stdio:"ignore"});
if(systemVersion.status!==0){
  console.error("LearnSpace requires Python 3.12 or newer. Run start.bat to install it.");
  process.exit(1);
}

if(existsSync(python)){
  const venvVersion=spawnSync(python,["-c","import sys; raise SystemExit(0 if sys.version_info >= (3, 12) else 1)"],{stdio:"ignore"});
  if(venvVersion.status!==0){
    const backendRoot=path.resolve(root,"backend")+path.sep;
    if(!path.resolve(venv).startsWith(backendRoot))throw new Error("Refusing to replace an unexpected virtual environment path");
    console.log("Replacing an incompatible Python environment...");
    rmSync(venv,{recursive:true,force:true});
  }
}

if(!existsSync(python)){
  console.log("Preparing the local Python environment (first run only)...");
  const result=spawnSync(bootstrapPython[0],[...bootstrapPython.slice(1),"-m","venv",venv],{stdio:"inherit"});
  if(result.status!==0)process.exit(result.status??1);
}

const projectFile=path.join(root,"backend","pyproject.toml");
const dependencyStamp=path.join(venv,".learnspace-dependencies");
const expectedStamp=createHash("sha256").update(readFileSync(projectFile)).digest("hex");
const dependencyCheck=spawnSync(python,["-c","import fastapi, sqlalchemy, jwt, pwdlib, httpx, redis, arq, boto3, multipart, email_validator, authlib, openai, yt_dlp, aiosqlite"],{stdio:"ignore"});
const savedStamp=existsSync(dependencyStamp)?readFileSync(dependencyStamp,"utf8").trim():"";
if(dependencyCheck.status!==0||savedStamp!==expectedStamp){
  console.log("Installing or repairing backend dependencies...");
  const result=spawnSync(python,["-m","pip","install","-e","backend[dev]"],{stdio:"inherit"});
  if(result.status!==0)process.exit(result.status??1);
  writeFileSync(dependencyStamp,expectedStamp);
}

const localEnv={};
const envPath=path.join(root,".env.local");
if(existsSync(envPath))for(const line of readFileSync(envPath,"utf8").split(/\r?\n/)){
  const split=line.indexOf("=");
  if(split>0&&!line.trim().startsWith("#"))localEnv[line.slice(0,split).trim()]=line.slice(split+1).trim();
}
const env={...process.env,...localEnv,DATABASE_URL:"sqlite+aiosqlite:///./learnspace.db",INLINE_JOBS:"true",FRONTEND_URL:"http://localhost:3000",SESSION_SECRET:localEnv.SESSION_SECRET||process.env.SESSION_SECRET||"local-development-secret-that-is-long-enough",PYTHONUNBUFFERED:"1"};
console.log("Starting LearnSpace at http://localhost:3000 ...");
const bootstrap=spawnSync(python,["-m","app.bootstrap"],{cwd:path.join(root,"backend"),env,stdio:"inherit"});
if(bootstrap.status!==0)process.exit(bootstrap.status??1);
const api=spawn(python,["-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000","--reload"],{cwd:path.join(root,"backend"),env,stdio:"inherit"});
const web=spawn(process.platform==="win32"?"npm.cmd":"npm",["run","dev"],{cwd:root,env,stdio:"inherit",shell:process.platform==="win32"});
let closing=false;
function close(code=0){if(closing)return;closing=true;api.kill();web.kill();setTimeout(()=>process.exit(code),250);}
process.on("SIGINT",()=>close());
process.on("SIGTERM",()=>close());
api.on("exit",code=>{if(!closing)close(code??1);});
web.on("exit",code=>{if(!closing)close(code??1);});
