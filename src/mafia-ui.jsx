import React from "react";
import "./mafia-ui.css";

export const art = (name) => `/ui/mafia/${name}.png`;
const looks = ["bun", "crop", "bob", "curl", "pony", "part", "braid"];

export function Art({ name, size = 28, label }) {
  return <img className="mf-art" src={art(name)} width={size} height={size} alt={label || ""} />;
}

export function Avatar({ seat = 0, ghost = false }) {
  return <span aria-hidden="true" className={`mf-avatar${ghost ? " is-ghost" : ""}`} style={{ "--chip": `url("${art(ghost ? "chip-ghost" : "chip")}")` }}>
    <span className={`mf-silhouette mf-${looks[seat % looks.length] || looks[0]}`} />
  </span>;
}

export function Seat({ name, seat, ghost, selected, disabled, onClick, current }) {
  const content = <><Avatar seat={seat} ghost={ghost} /><span className="mf-seat-name">{name}</span></>;
  const className = "mf-seat" + (selected || current ? " is-selected" : "");
  return onClick
    ? <button className={className} disabled={disabled} aria-pressed={!!selected} onClick={onClick}>{content}</button>
    : <div className={className} aria-current={current || undefined}>{content}</div>;
}

export function Marks({ wounds, suspicions }) {
  return <span className="mf-marks">
    <span aria-label={`Раны: ${wounds ?? 0}`}><Art name="mark-wound" size={24} />{wounds ?? 0}</span>
    <span aria-label={`Подозрения: ${suspicions ?? 0}`}><Art name="mark-suspect" size={24} />{suspicions ?? 0}</span>
  </span>;
}
