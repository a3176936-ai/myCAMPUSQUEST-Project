import { useEffect, useState } from "react";
import { Button, Card, PageHeading, Spinner } from "../components/UI";
import { getTimetable } from "../services/campusService";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function Timetable() {
  const [day, setDay] = useState(days[0]);
  const [timetable, setTimetable] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function loadTimetable() {
    setLoading(true);
    setLoadError("");
    try {
      setTimetable(await getTimetable());
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadTimetable(); }, []);

  if (loading) return <Spinner label="Loading your timetable" />;
  if (loadError) return <div className="error-state"><strong>Couldn’t load your timetable</strong><p>{loadError}</p><Button type="button" variant="secondary" onClick={loadTimetable}>Retry</Button></div>;

  const schedule = timetable[day] || [];
  const nextClass = schedule[0];
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  return (
    <>
      <PageHeading eyebrow="MAKE ROOM FOR WHAT MATTERS" title="My timetable" description="Your week, organized in one place. Select a day to see what’s on." />
      <Card className="content-card"><div className="timetable-toolbar"><div><p className="eyebrow">WEEKLY SCHEDULE</p><h2>Week of {weekStart.toLocaleDateString("en", { month: "long", day: "numeric" })}</h2></div><span className="badge badge-cyan">{schedule.length} sessions</span></div>
        <div className="day-tabs" role="tablist" aria-label="Choose day">{days.map((item, index) => { const date = new Date(weekStart); date.setDate(weekStart.getDate() + index); return <button type="button" role="tab" aria-selected={day === item} className={`day-tab${day === item ? " day-tab-active" : ""}`} key={item} onClick={() => setDay(item)}><span>{item.slice(0, 3)}</span><strong>{date.getDate()}</strong></button>; })}</div>
        {nextClass ? <div className="today-highlight"><span>UP NEXT · {nextClass[0]}</span><strong>{nextClass[1]}</strong><small>{nextClass[2]}</small></div> : <p className="muted">No scheduled sessions for this day.</p>}
        <div className="schedule-list">{schedule.map(([time, title, room], index) => <div className="schedule-row" key={`${time}-${title}`}><span className="schedule-time">{time}</span><span className={`schedule-marker ${index % 2 ? "marker-purple" : ""}`} /><span className="schedule-details"><strong>{title}</strong><small>{room}</small></span><span className="badge badge-neutral">{index === 2 ? "Activity" : "Class"}</span></div>)}</div>
      </Card>
    </>
  );
}
