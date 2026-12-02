interface MaskIconProps {
  /** The file under `public/icons`, without its extension. */
  file: string;
  className?: string;
}

/** A Figma icon drawn as a mask, so it takes the text color of its row and theme. */
export function MaskIcon({ file, className = "size-6" }: MaskIconProps) {
  return (
    <span
      aria-hidden="true"
      data-icon={file.slice(file.lastIndexOf("/") + 1)}
      className={`shrink-0 bg-current mask-contain mask-center mask-no-repeat ${className}`}
      style={{ maskImage: `url(/icons/${file}.svg)` }}
    />
  );
}
