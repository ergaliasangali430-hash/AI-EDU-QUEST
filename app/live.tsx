"use client";
import {useState} from "react";
import {useApp,Head,Icon} from "./ui";
export function Live(){
 const {s,L,act,busy,notice,go}=useApp();
 const [selected,select]=useState(""),[name,setName]=useState(""),[level,setLevel]=useState(4),[invite,setInvite]=useState(""),[link,setLink]=useState("");
 const current=s.classes.find(c=>c.id===selected)||s.classes[0];
 const rank=s.ranks.find(r=>r.classId===current?.id);
 const teacher=s.role==="teacher";
 return <><section className="dashboard-greeting"><Head title={L("Привет, ","Сәлем, ")+s.user+"!"} text={L("Места обновляются автоматически после сдачи задания.","Тапсырма тапсырылғаннан кейін орындар автоматты түрде жаңарады.")}/>{!teacher&&<button className="purple" onClick={()=>go("home")}><Icon n="map"/>{L("К маршруту миссий","Миссиялар бағытына")}</button>}</section>
 {teacher&&s.hosted&&<><form className="panel form" onSubmit={async e=>{e.preventDefault();const r=await act("newClass",{name,level});if(r){select(r.id);setName("");setInvite("");setLink("")}}}><h2>{L("Добавить класс","Сынып қосу")}</h2><div className="inlineform"><input required placeholder="4А" aria-label={L("Название класса","Сынып атауы")} maxLength={30} value={name} onChange={e=>setName(e.target.value)}/><select aria-label={L("Год обучения","Оқу жылы")} value={level} onChange={e=>setLevel(Number(e.target.value))}><option value="3">{L("3 класс","3-сынып")}</option><option value="4">{L("4 класс","4-сынып")}</option></select><button className="purple" disabled={busy}>{L("Создать класс","Сынып құру")}</button></div></form></>}
 <div className="panel form"><h2>{teacher?L("Рейтинг класса","Сынып рейтингі"):L("Моё место","Менің орным")}</h2>
 <label>{L("Класс","Сынып")}<select value={current?.id||""} onChange={e=>{select(e.target.value);setInvite("");setLink("")}}>{s.classes.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
 {teacher&&s.hosted&&current&&<><button className="secondary" disabled={busy} onClick={async()=>{const r=await act("invite",{classId:current.id});if(r){setInvite(r.code);setLink(location.origin+"/?join="+r.code)}}}><Icon n="plus"/>{L("Пригласить учеников","Оқушыларды шақыру")}</button>{invite&&<div className="feedback success"><b>{invite}</b><p>{L("Код и ссылка действуют 24 часа. Отправь их ученикам класса.","Код пен сілтеме 24 сағат жарамды. Оларды сынып оқушыларына жібер.")}</p><label>{L("Ссылка на регистрацию","Тіркелу сілтемесі")}<input readOnly value={link} onFocus={e=>e.target.select()}/></label><button className="secondary" onClick={()=>navigator.clipboard.writeText(link).then(()=>notice(L('Ссылка скопирована','Сілтеме көшірілді'))).catch(()=>{})}>{L("Скопировать ссылку","Сілтемені көшіру")}</button></div>}</>}
 {teacher&&rank&&<p>{L("Учеников в классе","Сыныптағы оқушылар")} · {rank.total}</p>}
 {rank?.rows.length?<div className="ranktable" aria-live="polite">{rank.rows.map(r=><div className="rankrow" key={r.id}><strong>#{r.place}</strong><b>{r.name}</b><span>{r.points} {L("баллов","ұпай")}</span><span>{r.done} {L("сдано","тапсырылды")}</span></div>)}</div>:<p>{L("Место появится после первой сданной работы.","Орын бірінші тапсырма тапсырылғаннан кейін көрінеді.")}</p>}
 {teacher&&current&&<><h3>{L("Ученики класса","Сынып оқушылары")}</h3>{s.users.filter(u=>u.classes.includes(current.id)).map(u=><div key={u.id}>{u.name}</div>)}</>}
 <small>{L("В зачёт идёт лучший результат по каждому заданию. При равных баллах учитывается число сданных заданий.","Әр тапсырма бойынша ең жақсы нәтиже есептеледі. Ұпай тең болса, тапсырылған жұмыстар саны ескеріледі.")}</small></div></>;
}
