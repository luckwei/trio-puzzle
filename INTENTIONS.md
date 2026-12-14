# Trio design intentions

Keep this record alongside the game. When the user requests a change or endorses a direction, record what it should achieve and why it matters. Use these intentions to guide a rebuild even if the layout, code, or platform changes.

## A fixed puzzle to work through

- Give the player 12 cards with exactly six distinct sets. Apply the SET rule independently to number, shading, color, and shape. For each feature, all three values must match or all three must differ.
- Keep the cards in place as sets are found. A card can belong to several sets. Let the player refresh whenever they want a new puzzle.
- Show which combinations were found with miniature versions of the three cards, in discovery order. Label this area “Found” with the count in parentheses.
- Group the cards visually so patterns are easier to scan. Sort by number from one to three, then by shading from outline to striped to solid, then by color and shape in preset order.

## Feedback on the cards

- Give a clear signal on the third click. Outline all three submitted cards in green for a valid set or red for an invalid trio, then let the outline fade back to the normal card. Let the visual response carry the meaning and announce the result for screen readers.
- Keep the card faces clean. Use the selection outline and background for active selections, and leave visible card numbers and checkmarks off. Keep the play screen free of introductory copy and a separate board heading.
- When two selected cards are part of an already-found set, dim and disable only the card that would complete that trio. As soon as the player changes their selection, make that card available for other sets.
- Let a player ask for just enough help to get started. A lightbulb reveals one card per press from the same unsolved set, up to all three. The adjacent X clears the hint on demand.
- Make completion feel distinct. After the sixth set, leave the board light gold and play a brief confetti burst. Honor reduced-motion preferences.

## A place for each activity

- Keep the game centered vertically and horizontally when the screen is large enough. Let the layout scroll when the board and findings need more room.
- Use three separate screens. The Trio logo returns to play, a gear opens card settings, and a question mark opens How to play. Switching screens keeps the current puzzle and player progress intact.
- Put the lightbulb and its clear button, and Refresh puzzle, directly beneath the board on the game screen. Keep the header for navigation.

## Presets and learning

- Provide curated presets using Trio’s own symbols and palettes so players can change the look in one action. The Classic SET preset was removed to keep Trio’s presentation distinct from the original game.
- Show each preset’s name and sample cards before the player chooses it. Let them click the full preview to choose one preset at a time, with a visible selected state and keyboard support.
- Keep each card’s four values separate from its appearance. A preset maps those values to shapes and colors so the board, previews, and matching logic can share the same card representation. Use SVG paths so the symbols have clean curves at board and preview sizes, with outline, stripes, and solid fill applied to the same path.
- Apply a preset to the board, found combinations, and examples. Keep the chosen preset when refreshing the puzzle.
- Teach the four dimensions one at a time with a visual trio where the other three dimensions match. Then show valid sets where two dimensions differ and where three dimensions differ. The examples should show how to check one feature at a time.
- Credit Marsha Jean Falco and the original SET game in an About section beneath the instructions. Link to the original game and make Trio’s independent status clear. Credit Luck as the creator, link his GitHub and LinkedIn, and explain that Trio is a fun project for learning software development and deployment.
