// App icon drawn with plain boxes so next/og can render it to PNG at any size.
// Full-bleed background with the mark inside the central 60%, so it also works as a maskable icon.
export function IconArt({ size }: { size: number }) {
  const s = size;
  return (
    <div
      style={{
        width: s,
        height: s,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #ff5f6d 0%, #7b2ff7 100%)",
      }}
    >
      <div
        style={{
          width: s * 0.56,
          height: s * 0.4,
          borderRadius: s * 0.07,
          background: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: `0 ${s * 0.06}px`,
        }}
      >
        <div
          style={{
            width: s * 0.22,
            height: s * 0.22,
            borderRadius: s * 0.11,
            background: "#7b2ff7",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div style={{ width: s * 0.07, height: s * 0.07, borderRadius: s * 0.035, background: "#ffffff" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: s * 0.15 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: s * 0.15, height: s * 0.028, borderRadius: s * 0.014, background: "#c4b5fd" }} />
          ))}
        </div>
      </div>
    </div>
  );
}
