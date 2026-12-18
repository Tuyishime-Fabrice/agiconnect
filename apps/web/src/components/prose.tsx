/** Renders CMS HTML. The API sanitises it on save (sanitize-html allow-list), so it is safe to inject here. */
export function Prose({ html }: { html: string }) {
  return (
    <div
      className="reading max-w-3xl space-y-4 text-[1.0625rem] leading-relaxed [&_a]:text-green-600 [&_a]:underline [&_h2]:mt-10 [&>:first-child]:mt-0 [&_h2]:text-xl [&_h2]:sm:text-2xl [&_h3]:mt-6 [&_h3]:font-bold [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
