/**
 * English texts: the source of truth. Every other language file must have
 * exactly these keys (TypeScript checks it), so nothing is half-translated.
 *
 * `{name}` is a placeholder filled in by t("key", { name: value }).
 */
const en = {
  // Language picker
  "lang.label": "Language",

  // Page
  "page.workshop": "AI Developers Workshop",
  "page.title": "World Trip Planner",
  "page.tagline":
    "A multi-agent assistant that plans realistic trips anywhere in the world.",
  "page.badge": "✨ Now planning trips: try the form below",
  "page.changelog": "Changelog",
  "page.inEnglish": "(in English)",

  // Shared
  "common.thinking": "Thinking…",
  "common.error": "Something went wrong. Try again.",
  "common.offline": "Couldn't connect. Check your internet and try again.",

  // Quote and joke buttons
  "quote.button": "💬 Show me a quote",
  "quote.connected": "✓ Gemini is connected",
  "joke.button": "😄 Tell me a joke",

  // Trip form
  "trip.heading": "Plan your trip",
  "trip.startCity": "Starting city",
  "trip.startCityPlaceholder": "Type your starting city",
  "trip.destination": "Destination",
  "trip.destinationPlaceholder": "Japan: Kyoto and Osaka",
  "trip.month": "Month",
  "trip.monthPlaceholder": "Choose a month",
  "trip.days": "Days (1–{max})",
  "trip.travelers": "Travelers",
  "trip.travelersPlaceholder": "2 adults, 1 senior",
  "trip.currency": "Currency",
  "trip.budget": "Total budget ({symbol})",
  "trip.interests": "Interests",
  "trip.interestsPlaceholder": "Forts, food",
  "trip.submit": "🗺️ Plan my trip",
  "trip.loading": "Planning your trip…",
  "trip.wait": "This usually takes 10–30 seconds.",
  "trip.tips": "💡 Tips",
  "trip.disclaimer":
    "Travel times, seasons and costs are AI estimates. Check before you book.",
  "trip.readError": "Couldn't read the plan. Please try again.",

  // Day card
  "day.title": "Day {n}",
  "day.morning": "Morning",
  "day.afternoon": "Afternoon",
  "day.evening": "Evening",
  "day.hours": "about {hours} h",
  "day.estimate": "(estimate)",
  "day.costNote": "(estimate for the group)",

  // Follow-up chat
  "chat.heading": "Ask about your trip",
  "chat.intro":
    "Ask follow-up questions about this plan, like what to pack or where to eat.",
  "chat.placeholder": "Type your question…",
  "chat.send": "Send",
  "chat.stop": "Stop",
  "chat.you": "You",
  "chat.planner": "Planner",
  "chat.typing": "Planner is typing…",
  "chat.error": "Couldn't get an answer. Please try again.",
  "chat.suggest1": "What should we pack?",
  "chat.suggest2": "Where should we eat on day 1?",
  "chat.suggest3": "How can we save money on this trip?",

  // Plan actions
  "plan.copy": "📋 Copy plan",
  "plan.copied": "✓ Copied",
  "plan.copyFailed": "Couldn't copy. Select the text and copy it yourself.",
  "plan.saved": "Your last plan, saved on this device",
  "plan.clear": "Clear plan",

  // Currency calculator
  "fx.heading": "💱 Currency calculator",
  "fx.amount": "Amount",
  "fx.from": "From",
  "fx.to": "To",
  "fx.swap": "Swap currencies",
  "fx.rate": "1 {from} = {rate} {to}",
  "fx.updated": "Rates from {date}",
  "fx.credit": "Rates by Exchange Rate API",
  "fx.note":
    "Mid-market rates, for planning only. Banks and cards usually charge a little more.",
  "fx.unavailable":
    "Exchange rates aren't available right now. Please try again later.",
  "fx.loading": "Loading today's rates…",
  "fx.alsoIn": "Also show costs in",
  "fx.noConvert": "Don't convert",

  // Form errors
  "err.required": "{field} is required",
  "err.tooLong": "{field} is too long",
  "err.month": "Pick a month",
  "err.daysNumber": "Enter the number of days",
  "err.daysWhole": "Days must be a whole number",
  "err.daysMin": "Trips are at least 1 day",
  "err.daysMax": "Trips are at most {max} days",
  "err.currency": "Pick a currency",
  "err.budgetNumber": "Enter a budget",
  "err.budgetWhole": "Budget must be a whole number",
  "err.budgetPositive": "Budget must be more than 0",

  // Games: section and tabs
  "games.heading": "🎮 Games",
  "games.choose": "Choose a game",
  "games.ticTacToe": "Tic-tac-toe",
  "games.memory": "Memory match",
  "games.rps": "Rock, paper, scissors",
  "games.hangman": "Hangman",
  "games.four": "Four in a row",
  "games.snake": "Snake",
  "games.kite": "Kite Flight",

  // Games: shared
  "game.newGame": "New game",
  "game.youWin": "🎉 You win!",
  "game.cpuWins": "🤖 The computer wins.",
  "game.draw": "🤝 It's a draw.",
  "game.start": "Start",
  "game.playAgain": "Play again",
  "game.score": "Score {score}",
  "game.over": "💥 Game over · Score {score}",

  // Games: one by one
  "ttt.turn": "Your turn: you're X.",
  "memory.moves": "Moves: {moves}",
  "memory.won": "🎉 You won in {moves} moves!",
  "rps.pick": "Pick one to play.",
  "rps.rock": "Rock",
  "rps.paper": "Paper",
  "rps.scissors": "Scissors",
  "rps.result": "You: {you} · Computer: {cpu} · {result}",
  "rps.score": "Wins {wins} · Losses {losses} · Draws {draws}",
  "rps.reset": "Reset score",
  "hangman.prompt": "Guess the secret word · {left} wrong guesses left",
  "hangman.won": "🎉 You got it!",
  "hangman.lost": "😢 Out of guesses. The word was {word}.",
  "hangman.newWord": "New word",
  "hangman.setup": "Player 1: type a secret word for player 2 to guess.",
  "hangman.secretLabel": "Secret word",
  "hangman.hideHint": "Don't let player 2 look while you type.",
  "hangman.start": "Start guessing",
  "hangman.invalid": "Use 2–20 letters A–Z. Spaces are OK.",
  "four.turn": "Your turn: pick a column to drop a 🟡.",
  "snake.ready": "Press Start, then use the arrow keys or WASD.",
  "kite.ready": "Click the sky, then press Space or tap to fly.",
  "kite.result": "💥 Score {score} · Best {best}",
  "kite.tapToFly": "Tap to fly",
  "kite.howTo": "Space, click or tap to lift the kite",
  "kite.gameOver": "Game over",
  "kite.retry": "Tap to try again",
};

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;

export default en satisfies Messages;
