export function Avatar({ name, url, size = 48 }: { name: string; url: string | null; size?: number }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return url ? (
    <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} loading="lazy" />
  ) : (
    <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center rounded-full bg-forest-500 font-bold text-terracotta-500" style={{ width: size, height: size }}>
      {initials}
    </span>
  );
}
