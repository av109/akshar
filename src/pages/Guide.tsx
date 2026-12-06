export default function Guide() {
  return (
    <div>
      <h2>Typing guide</h2>Open Settings to change caret shape, motion and
      scrolling. Choose Hindi 200 for the common-word list.{" "}
      <p>
        For Windows Hindi, select the matching Hindi layout in Windows. For
        either guided mode, switch Windows to English (US) and follow the
        highlighted keys. Remington GAIL uses ty for जल and fd for कि. InScript
        uses pn for जल and kf for कि. InScript uses Shift + period for । and d
        for the halant. Backspace undoes one guided key. Space advances. A
        matching final word ends the test automatically. Press Space to submit
        an incorrect final word when allowed. Esc restarts.
      </p>
      <p>
        Correct before space requires an exact match. Allow skipping permits
        empty or unfinished words. Backspace across words lets you revisit
        earlier entries.
      </p>
      <h3>Practice scores</h3>Five units equal one standard word. Correct text
      turns ivory, errors turn red, and the yellow caret marks the next
      syllable. Use Show / hide typed text to edit earlier input. Both modes
      count normalized Unicode code points, including matras and spaces. Compare
      scores within the same input mode.
      <p>
        Raw WPM counts added units including retyping. Net WPM counts retained
        correct positions per minute, divided by five. Errors count remaining
        wrong, extra and omitted positions in submitted words. The unfinished
        suffix is ignored. Accuracy equals correct positions divided by correct
        plus errors. Corrections clear errors.
      </p>
      Consistency uses complete five-second samples of input speed. It appears
      after ten seconds and equals 100 × (1 − standard deviation / mean),
      floored at zero. Pauses count. Scores are practice estimates. History
      stays in this browser unless you sync it.
    </div>
  );
}
