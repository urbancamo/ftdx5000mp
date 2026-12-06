export function AboutPage() {
  return (
    <article className="prose">
      <h1>About &amp; sources</h1>
      <p>
        This site presents the operating manual for the Yaesu FTDX5000 series transceivers in a searchable form. It is an
        independent project and is not affiliated with or endorsed by Yaesu.
      </p>
      <h2>Sources</h2>
      <p>
        <strong>FTDX5000 Series Operating Manual (EH036H207)</strong> — Yaesu Musen Co., Ltd., © 2013. Every section of this
        site is converted from it and shows the printed pages it came from. The wording is kept exactly as printed; suspected
        errors in the original are recorded separately rather than corrected in the text.
      </p>
      <p>
        Community sources (such as user groups) may be added later. They will always be shown separately from the manual and
        credited to their authors with a link to where they were posted.
      </p>
      <h2>How the conversion is checked</h2>
      <p>
        Each section is compared with the PDF’s own text, word for word and in order; tables are checked row by row. Content
        read from drawings (such as connector pin labels) is marked and checked by hand. Sections marked “not yet reviewed”
        have passed the automatic checks but have not yet been read through by a person.
      </p>
    </article>
  );
}
