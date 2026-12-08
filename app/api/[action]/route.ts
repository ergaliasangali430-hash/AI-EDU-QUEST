import {env} from "cloudflare:workers";
import {handle} from "../../../lib/api";
export const dynamic="force-dynamic";
function dispatch(req:Request){const db=env.DB;if(!db)return Response.json({error:"database"},{status:503});return handle(req,{one:(q,...p)=>db.prepare(q).bind(...p).first(),write:async(q,...p)=>(await db.prepare(q).bind(...p).run()).meta.changes})}
export const GET=dispatch;
export const POST=dispatch;