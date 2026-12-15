/**
 * The one place the site's content width is decided.
 *
 * Every band of the page is full-bleed - the hero's sky runs edge to edge -
 * and its *contents* are lined up on this container, so a heading in the hero
 * sits on the same left edge as a heading three sections down. Hard-coding
 * `max-w-...` per section is how that alignment drifts.
 *
 * 1400px rather than Tailwind's `max-w-7xl` (1280px): the reference layout
 * runs the search bar nearly edge to edge on a desktop monitor, and seven
 * fields plus a call to action genuinely need the room.
 */
export function Container({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={`mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8 ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
