export default function Logo({ size = 40 }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 text-white shadow-md shrink-0"
      style={{ width: size, height: size }}
    >
      <span
        className="font-bold leading-none"
        style={{ fontSize: size * 0.5, fontFamily: "'Times New Roman', serif" }}
      >
        π
      </span>
      <span
        className="font-semibold leading-none tracking-wider -mt-0.5"
        style={{ fontSize: size * 0.22 }}
      >
        AI
      </span>
    </div>
  );
}
