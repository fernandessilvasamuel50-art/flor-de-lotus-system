// Each square occupies one cell of the 3 × 2 watercolour sheet.
const position: Record<string, string> = {
  reflexologia: '50% 0%',
  spa: '100% 0%',
  pedicure: '0% 100%',
  manicure: '50% 100%',
};

export function Illustration({ kind }: { kind: string }) {
  return (
    <span
      aria-hidden="true"
      className={kind === 'podologia' ? 'watercolour podiatry' : 'watercolour'}
      style={{ backgroundPosition: position[kind] }}
    />
  );
}
