import names from "./paths.json";

export default function NameArt({ id }: { id: number }) {
  const name = names[id - 1];
  if (!name) return null;
  return (
    <svg key={id} className="name-art" role="img" aria-label={name.name}
      viewBox={name.viewBox} fill="currentColor">
      <path d={name.d} />
    </svg>
  );
}
