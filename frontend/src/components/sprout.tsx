import Image from 'next/image';
export function Sprout() {
  return (
    <Image
      src="/botanica/raminho.webp"
      alt=""
      aria-hidden
      className="sprout"
      width={64}
      height={45}
    />
  );
}
