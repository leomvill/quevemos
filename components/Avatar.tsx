type AvatarUser = { name?: string | null; email?: string | null; avatarUrl?: string | null; avatarIcon?: string | null };

/** Foto de perfil: el ícono que elegiste, o tu foto de Letterboxd, o tu inicial. */
export default function Avatar({ user, size = 34 }: { user: AvatarUser; size?: number }) {
  const style = { width: size, height: size };
  if (user.avatarIcon && user.avatarIcon !== "letterboxd") {
    return (
      <span style={{ ...style, fontSize: size * 0.55 }} className="grid shrink-0 place-items-center rounded-full bg-surface-2 leading-none ring-1 ring-line">
        {user.avatarIcon}
      </span>
    );
  }
  if (user.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatarUrl} alt="" style={style} className="shrink-0 rounded-full object-cover ring-1 ring-line" referrerPolicy="no-referrer" />;
  }
  const initial = (user.name || user.email || "?").trim()[0]?.toUpperCase();
  return (
    <span style={{ ...style, fontSize: size * 0.42 }} className="accent-grad grid shrink-0 place-items-center rounded-full font-display">
      {initial}
    </span>
  );
}
