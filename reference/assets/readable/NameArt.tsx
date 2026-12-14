import names from "./Lateef/paths.json";

export default function NameArt({id}: {id: number}) {
  const name = names[id - 1];
  if (!name) return null;
  return (
    <svg key={id} viewBox={name.viewBox} role="img" lang="ar"
      aria-label={name.arabic} fill="currentColor"
      style={{width:"100%",height:"clamp(150px, 32svh, 340px)"}}>
      {name.paths.map((d,i) => <path key={i} d={d} />)}
    </svg>
  );
}
