import Image from 'next/image';

export function Illustration({
  kind,
  full = false,
}: {
  kind: string;
  full?: boolean;
}) {
  return (
    <Image
      className="watercolour"
      src={`/servicos/${kind}.webp`}
      alt=""
      width={640}
      height={640}
      sizes={
        full
          ? '(max-width: 920px) 176px, 242px'
          : '(max-width: 760px) 84px, 96px'
      }
      quality={75}
    />
  );
}
