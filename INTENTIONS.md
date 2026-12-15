# Trio design intentions

Keep this record alongside the game. When the user requests a change or endorses a direction, record what it should achieve and why it matters. Use these intentions to guide a rebuild even if the layout, code, or platform changes.

## A fixed puzzle to work through

- Give the player 12 cards with exactly six distinct sets. Apply the SET rule independently to number, shading, color, and shape. For each feature, all three values must match or all three must differ.
- Keep the cards in place as sets are found. A card can belong to several sets. Let the player choose New puzzle in Free Play to deal a different board. Use a looping arrow for Restart and crossed shuffle arrows for a new puzzle or deck. Enable Restart once the player has found a set. Reset to the same cards in the same order and give a brief visual acknowledgement.
- Reserve six visible slots beneath “Found” from the start so the board stays steady as progress grows. Reveal each found trio in the next slot with a one-by-one rise. Keep the count in parentheses.
- Keep the main board in shuffled deal order. Within each found trio, sort by number from one to three, then by shading from outline to striped to solid, then by color and shape in preset order.

## Game modes

- Use a single radio-style pill switch in the header for Daily, Free Play, and ★ Deck Run. Keep Daily’s calendar in Daily, and keep the new-board control in Free Play. Keep a run or puzzle in memory when switching modes.
- Give Deck Run the same matching rule and a shuffled 81-card deck. Remove valid sets and refill their slots to 12, leaving surviving cards in place whenever possible. Deal extra cards in groups of three only when there is no set to play. End when the deck is empty and no sets remain, even if some cards are left on the table. Display the found-set count and stock size. Allow restarting the same shuffle or starting a new run.

## Daily puzzles

- Open on today’s puzzle. Let the player select today or a past date in a calendar, and disable future dates using the player’s local clock.
- Use a line-art calendar button and display the active day in day–short month–year order, for example “14 Dec 2026.” Open the selected day immediately and mark completed days in the calendar. Save daily sets, completion history, and the sound preference in browser storage. Let players transfer Daily progress with a versioned save string or text file. Import merges progress without an account or backend. Restart clears the current run but keeps completion history. Give each date a stable board shared by anyone who chooses that date. Generate it in the browser from a versioned date seed. Keep a separate random mode for players who want another board.

## Feedback on the cards

- Give a clear signal on the third click. Outline all three submitted cards in green for a valid set or red for an invalid trio, then let the outline fade back to the normal card. Let the visual response carry the meaning and announce the result for screen readers.
- Keep the card faces clean. Use the selection outline and background for active selections, and leave visible card numbers and checkmarks off. Keep the play screen free of introductory copy and a separate board heading.
- When two selected cards are part of an already-found set, dim and disable only the card that would complete that trio. As soon as the player changes their selection, make that card available for other sets.
- Let a player ask for just enough help to get started. One lightbulb button briefly pulses a single card from an unsolved set, then fades back. Repeat presses pulse the same card until that set is solved. Use line icons for the hint and sound controls.
- Play a two-note chime for a valid set and a short fanfare on completion. Put a sound toggle on the game screen so players can mute these effects.
- Make completion feel distinct. After the sixth set, leave the board light gold and play a brief confetti burst. Honor reduced-motion preferences.

## A place for each activity

- Keep the game centered on large screens. Use a compact three-column board on portrait phones and a four-column board in short landscape layouts. Aim to fit play on one screen while allowing scroll when a viewport or larger text needs extra space. Use a near-white page background and the original soft-purple board, with a deeper gold for completion.
- Use the three-shape Trio mark in the header and browser tab, and use “Trio” as the page title. Open Settings, How to play, and the calendar in modal dialogs with a close button and a soft fade. Close with the X, Escape, or a backdrop click. Closing returns to the current puzzle and keeps its state.
- Put the lightbulb, sound toggle, and puzzle controls in one toolbar directly above the board. Keep the daily date beside the calendar icon. Keep the header for navigation. On a new deal, move a diagonal bounce from the upper left across the board. Keep each old card visible until the wave reaches it, then swap it for the new card during its transition. Fade the board’s completion color and the Found area as puzzles change. Slide the mode pill and briefly fade the game content when changing modes. Use a soft yellow gradient for Hint and a soft blue gradient for Sound in every mode. Honor reduced-motion preferences.

## Presets and learning

- Provide curated presets using Trio’s own symbols and palettes so players can change the look in one action. The Classic SET preset was removed to keep Trio’s presentation distinct from the original game.
- Show each preset’s name and sample cards before the player chooses it. Let them click the full preview to choose one preset at a time, with a visible selected state and keyboard support.
- Keep each card’s four values separate from its appearance. A preset maps those values to shapes and colors so the board, previews, and matching logic can share the same card representation. Use SVG paths so the symbols have clean curves at board and preview sizes, with outline, stripes, and solid fill applied to the same path.
- Apply a preset to the board, found combinations, and examples. Keep the chosen preset across deals, replays, and visits. Put the off-by-default S cheat shortcut in a collapsed Dev mode section in Settings. Each press solves exactly one set via normal scoring to support testing. Remember the toggle in the browser.
- Teach the four dimensions one at a time with a visual trio where the other three dimensions match. Then show valid sets where two dimensions differ and where three dimensions differ. The examples should show how to check one feature at a time.
- Credit Marsha Jean Falco and the original SET game in an About section beneath the instructions. Link to the original game and make Trio’s independent status clear. Credit Luck as the creator, link his GitHub and LinkedIn, and explain that Trio is a fun project for learning software development and deployment.

## Reviewing motion and sound

- Preview motion and sound options in a separate local lab before choosing effects for the live game. Luck approved diagonal bounce, one-by-one rise, two-note chime, and short fanfare. Keep the lab separate from the game.
