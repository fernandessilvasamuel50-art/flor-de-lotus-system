export function Illustration({
  kind,
  full = false,
}: {
  kind: string;
  full?: boolean;
}) {
  const spa = kind === 'spa',
    hand = kind === 'manicure',
    polish = hand || kind === 'pedicure';
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 112"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={full ? 1.65 : 2.8}
    >
      {full && (
        <>
          <path
            fill="#edd4be"
            opacity=".45"
            stroke="none"
            d="M21 86C-8 58 33 6 70 13S127 88 84 99Q49 109 21 86Z"
          />
          <path
            stroke="#ad7460"
            d="M76 104Q104 94 114 61M96 88Q84 76 96 62Q104 74 96 88Q109 74 117 78Q110 90 96 88M9 34q9 0 9-10q0 10 9 10q-9 0-9 10q0-10-9-10"
          />
        </>
      )}
      {spa ? (
        <>
          <path fill="#fff8ed" d="M12 61Q60 78 108 61Q103 96 60 96T12 61Z" />
          <path d="M12 61Q14 49 60 49T108 61M25 59q8-5 16 0t16 0t16 0t16 0M42 43C25 30 52 30 40 17M57 41C41 26 72 24 58 9M74 43C58 29 88 27 75 16M74 67q6-24 25-25q-4 18-25 25q15-7 29 2q-16 10-29-2" />
        </>
      ) : (
        <>
          {hand ? (
            <>
              <path
                fill="#fff9ef"
                d="M35 100L15 62Q13 53 22 57L36 71L23 29Q22 18 31 23L46 57L40 13Q44 3 49 14L57 54L58 20Q62 10 67 21L68 58L76 36Q85 29 84 41L77 83L68 101"
              />
              {[
                [29, 28],
                [45, 16],
                [63, 23],
                [80, 40],
              ].map(([x, y]) => (
                <ellipse key={x} cx={x} cy={y} rx="3" ry="5" fill="#aa665b" />
              ))}
            </>
          ) : (
            <>
              <path
                fill="#fff9ef"
                d="M38 34C13 46 41 65 40 85C40 109 76 110 72 83C68 64 90 52 75 26"
              />
              {[
                [34, 32, 5],
                [43, 23, 6],
                [54, 17, 6],
                [66, 15, 6],
                [81, 18, 9],
              ].map(([x, y, r]) => (
                <ellipse
                  key={x}
                  cx={x}
                  cy={y}
                  rx={r}
                  ry={r * 1.3}
                  fill={polish ? '#ad6b63' : '#fff9ef'}
                />
              ))}
              <path d="M42 40Q57 28 72 37M61 70Q61 50 73 47" />
            </>
          )}
          {polish ? (
            <path
              fill="#98515a"
              d="M110 8L88 22L94 30L116 18ZM91 26L82 33L78 32L82 27L89 23"
            />
          ) : (
            <>
              <path
                fill="#fcf0e3"
                d="M5 79Q15 75 18 47Q20 37 26 46L29 64L44 55C53 49 59 59 51 65L31 87L20 97M114 75L101 61L97 38Q94 30 90 40L86 58L74 52Q64 47 66 59L90 87L100 96"
              />
              <path d="M22 72L29 64M93 65L86 58" />
              {kind === 'reflexologia' && (
                <g stroke="#a95b45">
                  <circle cx="53" cy="51" r="10" />
                  <circle cx="53" cy="51" r="4" />
                </g>
              )}
            </>
          )}
        </>
      )}
    </svg>
  );
}
