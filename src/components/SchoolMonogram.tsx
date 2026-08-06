const logoGradients = [
  "from-[#e3eaf7] to-[#c9d8f0]",
  "from-[#eef1f8] to-[#d9e3f2]",
  "from-[#e7edf6] to-[#cdd9ee]",
  "from-[#e4eaf5] to-[#cfe0f4]",
  "from-[#edf1f9] to-[#d5e2f4]",
  "from-[#e2e9f5] to-[#c9d7ee]",
  "from-[#e9eef7] to-[#d3dff2]",
  "from-[#e6ecf6] to-[#ccdaf1]",
  "from-[#e5ebf5] to-[#d0ddf0]",
];

/** Gradient monogram used as a school's visual identity. */
export function SchoolMonogram({
  name,
  index,
  className = "size-12 text-sm",
}: {
  name: string;
  index: number;
  className?: string;
}) {
  const letters = name
    .split(" ")
    .filter((word) => !["of", "the", "for"].includes(word.toLowerCase()))
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br font-bold tracking-tight ${
        logoGradients[index % logoGradients.length]
      } ${className}`}
    >
      {letters}
    </span>
  );
}
