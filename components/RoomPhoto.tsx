import Image from "next/image";

interface Props {
  url: string;
  alt: string;
  className?: string;
}

export default function RoomPhoto({ url, alt, className = "" }: Props) {
  return (
    <div className={`relative overflow-hidden rounded bg-[var(--border)] ${className}`}>
      <Image
        src={url}
        alt={alt}
        fill
        className="object-cover"
        sizes="(max-width: 640px) 100vw, 400px"
      />
    </div>
  );
}
