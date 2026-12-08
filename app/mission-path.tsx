"use client";
import {lessons, lessonArt, t} from "../lib/lessons";
import {Icon, useApp} from "./ui";

export function MissionPath({start}: {start:(id:string)=>Promise<void>}) {
  const {s,L,lang,busy}=useApp();
  const routes=s.classes.map(group=>({group, missions:s.assignments.filter(a=>a.classId===group.id)}))
    .filter(route=>route.missions.length);
  if (!routes.length) return null;
  return <section className="mission-path" aria-labelledby="path-heading">
    <h2 id="path-heading">{L("Маршрут миссий","Миссиялар бағыты")}</h2>
    {routes.map(({group,missions})=><div className="mission-route" key={group.id}>
      {routes.length>1 && <h3>{group.name}</h3>}
      <ol>{missions.map((mission,index)=>{
        const status=s.missionStatus[mission.id], locked=status==="locked", passed=status==="passed";
        const lesson=lessons[mission.lesson-1];
        return <li className={"path-stop "+status} key={mission.id}>
          <span className="path-pin" aria-hidden="true">{passed?<Icon n="check"/>:locked?<Icon n="lock" size={16}/>:index+1}</span>
          <div className="path-mission">
            <img src={lessonArt(lesson)} alt="" loading="lazy"/>
            <div className="path-label">
              <small>{L("Миссия","Миссия")} {index+1} · {t(lesson.topic,lang)}</small>
              <h3>{t(mission.title,lang)}</h3>
              {locked && <p>{L("Откроется после успешной сдачи предыдущих миссий.","Алдыңғы миссияларды сәтті аяқтаған соң ашылады.")}</p>}
              {passed && <small className="path-passed">{L("Пройдено","Аяқталды")}</small>}
            </div>
            <button className={passed||locked?"secondary":"purple"} disabled={locked||busy} onClick={()=>start(mission.id)}>
              {passed?L("Повторить","Қайталау"):locked?L("Закрыто","Жабық"):status==="started"?L("Продолжить","Жалғастыру"):L("Начать","Бастау")}
            </button>
          </div>
        </li>
      })}</ol>
    </div>)}
  </section>;
}