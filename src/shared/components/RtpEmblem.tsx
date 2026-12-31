interface RtpEmblemProps {
  className?: string;
  variant?: 'silver' | 'light';
}

export function RtpEmblem({
  className = 'h-48 w-48',
  variant = 'silver',
}: RtpEmblemProps) {
  return (
    <img
      src="/rtp-logo.png"
      alt="ตราสัญลักษณ์สำนักงานตำรวจแห่งชาติ"
      className={`object-contain select-none ${
        variant === 'light'
          ? 'brightness-125 contrast-110 drop-shadow-xs'
          : ''
      } ${className}`}
    />
  );
}
