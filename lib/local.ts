import fs from "node:fs"
import path from "node:path"
import os from "node:os"

// New runtime snapshots, model responses and sync records stay outside the checkout.
function runtimePath(name:string){
    const dir=process.env.LINEUP_DATA_DIR||path.join(os.homedir(),".lineup")
    return path.join(dir,name+".json")
}
export function readLocal(name:string,fallback:any=null){
    const file=runtimePath(name)
    return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):fallback
}
export function saveLocal(name:string,value:any){
    const file=runtimePath(name)
    fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700})
    const tmp=file+"."+crypto.randomUUID()+".tmp"
    fs.writeFileSync(tmp,JSON.stringify(value),{mode:0o600})
    fs.renameSync(tmp,file)
}
