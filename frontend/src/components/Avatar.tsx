const COLOURS = [
  "bg-[#FBE9EC] text-[#D92A42]",
  "bg-[#E3F5EA] text-[#1B6B3A]",
  "bg-[#FFF4DB] text-[#8A5A00]",
  "bg-[#E8EEFB] text-[#2A4BA0]",
  "bg-[#F1E6FB] text-[#6B2AA0]",
  "bg-[#E0F4F7] text-[#14676F]",
] as const;

// The same name always gets the same colour.
const colourFor = (name: string): string => {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return COLOURS[sum % COLOURS.length];
};

const initialsOf = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase() || "?";

// A round badge with the person's initials, e.g. "Jane Wanjiru" shows "JW".
export default function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${colourFor(name)}`}
    >
      {initialsOf(name)}
    </span>
  );
}